/**
 * Firebase, used only for the optional account (sign-in and backup).
 *
 * The web config comes from EXPO_PUBLIC_FIREBASE_* variables (see .env.example). These values are
 * not secret: access is controlled by the Firestore rules in firestore.rules. When they are missing,
 * `firebaseReady` is false and the app works exactly as before, with no account features.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
// getReactNativePersistence exists only in the React Native build; see src/types/firebase-auth-rn.d.ts.
import { getAuth, getReactNativePersistence, initializeAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { Platform } from 'react-native';

// Read each variable by its full name: Expo only inlines EXPO_PUBLIC_* values written this way.
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

/** True when the Firebase project is configured for this build. */
export const firebaseReady = !!(config.apiKey && config.projectId && config.appId);

let services: { auth: Auth; db: Firestore } | null = null;

/** Firebase Auth and Firestore, created on first use. Only call when `firebaseReady`. */
export function firebase(): { auth: Auth; db: Firestore } {
  if (services) return services;
  if (!firebaseReady) throw new Error('Firebase is not configured');
  const fresh = getApps().length === 0;
  const app = fresh ? initializeApp(config) : getApp();
  // Keep people signed in between launches. initializeAuth may only run once per app.
  const auth =
    fresh && Platform.OS !== 'web'
      ? initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })
      : getAuth(app);
  services = { auth, db: getFirestore(app) };
  return services;
}
