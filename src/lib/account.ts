/**
 * Optional account: sign in with email, Google or Apple to back up and restore app data.
 *
 * Tule keeps working fully offline without an account. When someone signs in, their data is
 * merged with the copy in Firestore (users/{uid}) and every later change is uploaded a few
 * seconds after it happens. One document per person holds the data as a JSON string, because
 * Firestore cannot store arrays inside arrays (recipe drawings use them).
 *
 * Recipe photos stay on the phone they were taken on; only their recipes are backed up.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as AppleAuthentication from 'expo-apple-authentication';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Crypto from 'expo-crypto';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  signOut as firebaseSignOut,
  GoogleAuthProvider,
  OAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { create } from 'zustand';

import type { LogEntry, Meal, Plan, Settings } from '@/data/types';
import { firebase, firebaseReady } from './firebase';
import { t } from './i18n';
import { useAppStore, withDefaults } from './store';

/* ---------------- What can be used in this build ---------------- */

const inExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

export { firebaseReady };

/** Google sign-in needs native code, so it only works in an installed build, not Expo Go. */
export const googleAvailable =
  firebaseReady &&
  !inExpoGo &&
  Platform.OS !== 'web' &&
  !!GOOGLE_WEB_CLIENT_ID &&
  (Platform.OS !== 'ios' || !!GOOGLE_IOS_CLIENT_ID);

/**
 * Apple sign-in: iPhone only. In Expo Go Apple issues the token for Expo Go's own app ID, which
 * Firebase rejects, so it is only offered in an installed build.
 */
export async function appleAvailable(): Promise<boolean> {
  if (!firebaseReady || inExpoGo || Platform.OS !== 'ios') return false;
  return AppleAuthentication.isAvailableAsync().catch(() => false);
}

/** True in Expo Go, where only email sign-in can work. */
export const socialNeedsInstalledApp = firebaseReady && inExpoGo;

/* ---------------- Account state for the UI ---------------- */

export type SyncStatus = 'off' | 'syncing' | 'synced' | 'error';

export interface AccountUser {
  uid: string;
  email: string | null;
  name: string | null;
  /** 'password', 'google.com' or 'apple.com'. */
  provider: string;
}

interface AccountState {
  /** False until Firebase has said whether someone is signed in. */
  ready: boolean;
  user: AccountUser | null;
  status: SyncStatus;
  lastSync: number | null;
}

export const useAccount = create<AccountState>(() => ({
  ready: !firebaseReady,
  user: null,
  status: 'off',
  lastSync: null,
}));

const toAccountUser = (u: User): AccountUser => ({
  uid: u.uid,
  email: u.email,
  name: u.displayName,
  provider: u.providerData[0]?.providerId ?? 'password',
});

/* ---------------- Backup format and merging ---------------- */

interface Backup {
  v: 1;
  settings: Settings;
  onboarded: boolean;
  saved: string[];
  log: LogEntry[];
  plan: Plan | null;
  customMeals: Meal[];
}

/** The phone's data as it is uploaded: no sample week, and no local photo paths. */
function snapshot(): Backup {
  const s = useAppStore.getState();
  return {
    v: 1,
    settings: s.settings,
    onboarded: s.onboarded,
    saved: s.saved,
    log: s.log.filter((e) => !e.sample),
    plan: s.plan,
    customMeals: s.customMeals.map((m) => {
      const copy = { ...m };
      delete copy.photoUri;
      return copy;
    }),
  };
}

function parseBackup(json: unknown): Backup | null {
  if (typeof json !== 'string') return null;
  try {
    const b = JSON.parse(json) as Partial<Backup>;
    if (b.v !== 1) return null;
    return {
      v: 1,
      settings: withDefaults(b.settings),
      onboarded: !!b.onboarded,
      saved: Array.isArray(b.saved) ? b.saved : [],
      log: Array.isArray(b.log) ? b.log : [],
      plan: b.plan ?? null,
      customMeals: Array.isArray(b.customMeals) ? b.customMeals : [],
    };
  } catch {
    return null;
  }
}

/**
 * Combine the phone's data with the backup. Nothing is thrown away: saved meals, recipes and
 * logged meals are joined (the phone wins on a clash), and the newer plan is kept. Settings come
 * from the backup when this phone is being restored, otherwise the phone's own are kept.
 */
function applyBackup(remote: Backup, restoring: boolean) {
  const s = useAppStore.getState();

  const meals = new Map(remote.customMeals.map((m) => [m.id, m]));
  for (const m of s.customMeals) meals.set(m.id, m); // keeps this phone's photo

  const key = (e: LogEntry) => `${e.date}|${e.slot}`;
  const log = new Map(remote.log.map((e) => [key(e), e]));
  for (const e of s.log) if (!e.sample) log.set(key(e), e);
  // The sample week is only there to fill an empty Week tab. Drop it once real meals are back.
  if (!remote.log.length) for (const e of s.log) if (e.sample && !log.has(key(e))) log.set(key(e), e);

  const plan = !s.plan ? remote.plan : !remote.plan ? s.plan : remote.plan.createdAt > s.plan.createdAt ? remote.plan : s.plan;

  useAppStore.setState({
    settings: restoring ? remote.settings : s.settings,
    onboarded: s.onboarded || remote.onboarded,
    saved: [...new Set([...remote.saved, ...s.saved])],
    customMeals: [...meals.values()],
    log: [...log.values()].sort((a, b) => a.date.localeCompare(b.date)),
    plan,
    seeded: true,
  });
}

/* ---------------- Sync engine ---------------- */

// Which account this phone last synced with. A different (or no) value means "restore".
const LINK_KEY = 'tule-sync-uid';
const PUSH_DELAY = 2500;

let unsubscribeStore: (() => void) | null = null;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let lastPushed = '';

const userDoc = (uid: string) => doc(firebase().db, 'users', uid);

async function push(uid: string) {
  const json = JSON.stringify(snapshot());
  if (json === lastPushed) return;
  useAccount.setState({ status: 'syncing' });
  await setDoc(userDoc(uid), { json, v: 1, updatedAt: serverTimestamp() });
  lastPushed = json;
  useAccount.setState({ status: 'synced', lastSync: Date.now() });
}

function stopSync() {
  unsubscribeStore?.();
  unsubscribeStore = null;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = null;
  lastPushed = '';
}

async function startSync(uid: string) {
  stopSync();
  useAccount.setState({ status: 'syncing' });
  try {
    const snap = await getDoc(userDoc(uid));
    const remote = snap.exists() ? parseBackup(snap.data().json) : null;
    const linked = await AsyncStorage.getItem(LINK_KEY);
    if (remote) applyBackup(remote, linked !== uid);
    await AsyncStorage.setItem(LINK_KEY, uid);
    await push(uid);
  } catch {
    useAccount.setState({ status: 'error' });
  }
  // From now on, upload changes shortly after they happen.
  unsubscribeStore = useAppStore.subscribe(() => {
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      push(uid).catch(() => useAccount.setState({ status: 'error' }));
    }, PUSH_DELAY);
  });
}

/** Upload now, e.g. from a "Back up now" button. */
export async function syncNow(): Promise<void> {
  const u = useAccount.getState().user;
  if (!u) return;
  try {
    lastPushed = '';
    await push(u.uid);
  } catch (e) {
    useAccount.setState({ status: 'error' });
    throw e;
  }
}

/** Watch the sign-in state and keep data in sync. Call once, after saved data has loaded. */
export function useAccountSession(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !firebaseReady) return;
    const unsub = onAuthStateChanged(firebase().auth, (u) => {
      useAccount.setState({ ready: true, user: u ? toAccountUser(u) : null, status: u ? 'syncing' : 'off' });
      if (u) void startSync(u.uid);
      else stopSync();
    });
    return () => {
      unsub();
      stopSync();
    };
  }, [enabled]);
}

/* ---------------- Sign-in methods ---------------- */

export async function signInWithEmail(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(firebase().auth, email.trim(), password);
}

export async function createAccountWithEmail(email: string, password: string): Promise<void> {
  await createUserWithEmailAndPassword(firebase().auth, email.trim(), password);
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(firebase().auth, email.trim());
}

/** Returns false if the person closed the Google sheet. */
export async function signInWithGoogle(): Promise<boolean> {
  // Loaded on demand: the module needs native code that Expo Go does not have.
  const { GoogleSignin, isSuccessResponse } = await import('@react-native-google-signin/google-signin');
  GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID, iosClientId: GOOGLE_IOS_CLIENT_ID });
  if (Platform.OS === 'android') await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const res = await GoogleSignin.signIn();
  if (!isSuccessResponse(res)) return false;
  if (!res.data.idToken) throw new Error('google/no-id-token');
  await signInWithCredential(firebase().auth, GoogleAuthProvider.credential(res.data.idToken));
  return true;
}

/** Returns false if the person closed the Apple sheet. */
export async function signInWithApple(): Promise<boolean> {
  // Apple gets the hashed nonce; Firebase gets the raw one and checks they match.
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  let cred: AppleAuthentication.AppleAuthenticationCredential;
  try {
    cred = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: hashedNonce,
    });
  } catch (e) {
    if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return false;
    throw e;
  }
  if (!cred.identityToken) throw new Error('apple/no-id-token');
  const credential = new OAuthProvider('apple.com').credential({ idToken: cred.identityToken, rawNonce });
  const { user } = await signInWithCredential(firebase().auth, credential);
  // Apple shares the name only on the very first sign-in, so keep it.
  const name = [cred.fullName?.givenName, cred.fullName?.familyName].filter(Boolean).join(' ');
  if (name && !user.displayName) {
    await updateProfile(user, { displayName: name }).catch(() => {});
    useAccount.setState({ user: toAccountUser(user) });
  }
  return true;
}

/** Sign out. The data stays on this phone. */
export async function signOutAccount(): Promise<void> {
  const provider = useAccount.getState().user?.provider;
  stopSync();
  await AsyncStorage.removeItem(LINK_KEY);
  await firebaseSignOut(firebase().auth);
  if (provider === 'google.com') {
    const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
    await GoogleSignin.signOut().catch(() => {});
  }
}

/** Delete the backup and the account. The data on this phone is kept. */
export async function deleteAccount(): Promise<void> {
  const { auth } = firebase();
  const u = auth.currentUser;
  if (!u) return;
  stopSync();
  await deleteDoc(userDoc(u.uid));
  await deleteUser(u);
  await AsyncStorage.removeItem(LINK_KEY);
}

/** A short, friendly message for a sign-in or sync error. */
export function accountErrorMessage(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return t('That email address does not look right.');
    case 'auth/missing-password':
      return t('Enter your password.');
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return t('Email or password is wrong.');
    case 'auth/email-already-in-use':
      return t('There is already an account with this email. Sign in instead.');
    case 'auth/weak-password':
      return t('Use a password with at least 6 characters.');
    case 'auth/too-many-requests':
      return t('Too many tries. Wait a few minutes and try again.');
    case 'auth/network-request-failed':
    case 'unavailable':
      return t('No internet connection. Try again when you are online.');
    case 'auth/requires-recent-login':
      return t('For your safety, sign out, sign in again, then try once more.');
    case 'auth/account-exists-with-different-credential':
      return t('This email already uses another sign-in method. Use that one.');
    default:
      return t('Something went wrong. Please try again.');
  }
}
