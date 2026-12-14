import * as AppleAuthentication from 'expo-apple-authentication';
import { router } from 'expo-router';
import { ArrowLeft, CloudAlert, CloudCheck, CloudUpload, LogOut, Mail, RefreshCw } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, IconButton } from '@/components/Button';
import { Segmented } from '@/components/Segmented';
import { Text } from '@/components/Text';
import { COLORS, FONTS } from '@/data/constants';
import {
  accountErrorMessage,
  appleAvailable,
  createAccountWithEmail,
  deleteAccount,
  firebaseReady,
  googleAvailable,
  resetPassword,
  signInWithApple,
  signInWithEmail,
  signInWithGoogle,
  signOutAccount,
  socialNeedsInstalledApp,
  syncNow,
  useAccount,
  type AccountUser,
  type SyncStatus,
} from '@/lib/account';
import { t } from '@/lib/i18n';
import { useUiStore } from '@/lib/store';

type Mode = 'signin' | 'create';

const hhmm = (ms: number) => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** Sign in, create an account, or manage the backup. Reachable from Settings and onboarding. */
export default function AccountScreen() {
  const ready = useAccount((s) => s.ready);
  const user = useAccount((s) => s.user);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topbar}>
        <IconButton onPress={() => router.back()} accessibilityLabel={t('Back')}>
          <ArrowLeft size={20} color={COLORS.ink} />
        </IconButton>
        <Text variant="section" accessibilityRole="header" style={{ fontSize: 20 }}>
          {t('Account & backup')}
        </Text>
        <View style={{ width: 40 }} />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
          {!firebaseReady ? (
            <NotSetUp />
          ) : !ready ? (
            <ActivityIndicator color={COLORS.brand} style={{ marginTop: 60 }} />
          ) : user ? (
            <SignedIn user={user} />
          ) : (
            <SignedOut />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function NotSetUp() {
  return (
    <View style={styles.hero}>
      <View style={styles.heroIcon}>
        <CloudUpload size={28} color={COLORS.brand} />
      </View>
      <Text variant="title" style={styles.center}>
        {t('Backup is coming soon')}
      </Text>
      <Text variant="lead" style={[styles.center, { marginTop: 8 }]}>
        {t('Tule works fully on this phone. Signing in to back up your meals is not available in this version yet.')}
      </Text>
    </View>
  );
}

/* ---------------- Signed out ---------------- */

function SignedOut() {
  const showToast = useUiStore((s) => s.showToast);
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [apple, setApple] = useState(false);

  useEffect(() => {
    void appleAvailable().then(setApple);
  }, []);

  /** Run a sign-in action, showing a spinner and a friendly error. */
  const run = async (action: () => Promise<unknown>) => {
    setError('');
    setBusy(true);
    try {
      const done = await action();
      if (done !== false) showToast(t('Signed in. Backing up your meals.'));
    } catch (e) {
      setError(accountErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    if (!email.trim()) return setError(t('Enter your email address.'));
    void run(() => (mode === 'signin' ? signInWithEmail(email, password) : createAccountWithEmail(email, password)));
  };

  const forgot = async () => {
    if (!email.trim()) return setError(t('Type your email above, then tap "Forgot password?" again.'));
    setError('');
    try {
      await resetPassword(email);
      showToast(t('Check your email for a link to reset your password.'));
    } catch (e) {
      setError(accountErrorMessage(e));
    }
  };

  return (
    <>
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <CloudUpload size={28} color={COLORS.brand} />
        </View>
        <Text variant="title" style={styles.center}>
          {t('Keep your meals safe')}
        </Text>
        <Text variant="lead" style={[styles.center, { marginTop: 8 }]}>
          {t('Sign in to back up your saved meals, plans, recipes and settings, and get them back on a new phone. Tule still works without an account.')}
        </Text>
      </View>

      {apple ? (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={14}
          style={styles.apple}
          onPress={() => !busy && void run(signInWithApple)}
        />
      ) : null}
      {googleAvailable ? (
        <Button
          label={t('Continue with Google')}
          kind="secondary"
          disabled={busy}
          onPress={() => void run(signInWithGoogle)}
          icon={() => <Text style={styles.g}>G</Text>}
          style={{ marginTop: apple ? 10 : 0 }}
        />
      ) : null}
      {socialNeedsInstalledApp ? (
        <Text variant="caption" style={[styles.center, { marginBottom: 4 }]}>
          {t('Google and Apple sign-in work in the installed app. In Expo Go, use email.')}
        </Text>
      ) : null}

      <View style={styles.or}>
        <View style={styles.orLine} />
        <Text variant="caption">{apple || googleAvailable ? t('or use email') : t('Use your email')}</Text>
        <View style={styles.orLine} />
      </View>

      <Segmented
        options={[
          { id: 'signin', label: t('Sign in') },
          { id: 'create', label: t('Create account') },
        ]}
        value={mode}
        onChange={(m) => {
          setMode(m);
          setError('');
        }}
      />
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder={t('Email')}
        placeholderTextColor={COLORS.grey}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        accessibilityLabel={t('Email')}
        style={[styles.input, { marginTop: 14 }]}
      />
      <TextInput
        value={password}
        onChangeText={setPassword}
        placeholder={mode === 'create' ? t('Password (at least 6 characters)') : t('Password')}
        placeholderTextColor={COLORS.grey}
        secureTextEntry
        autoCapitalize="none"
        autoComplete={mode === 'create' ? 'new-password' : 'current-password'}
        textContentType={mode === 'create' ? 'newPassword' : 'password'}
        accessibilityLabel={t('Password')}
        returnKeyType="go"
        onSubmitEditing={submit}
        style={[styles.input, { marginTop: 10 }]}
      />
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <Button
        label={busy ? t('Please wait…') : mode === 'signin' ? t('Sign in') : t('Create account')}
        onPress={submit}
        disabled={busy}
        icon={(c) => <Mail size={18} color={c} />}
        style={{ marginTop: 16 }}
      />
      {mode === 'signin' ? <Button label={t('Forgot password?')} kind="text" onPress={() => void forgot()} disabled={busy} /> : null}
    </>
  );
}

/* ---------------- Signed in ---------------- */

const PROVIDER: Record<string, string> = {
  'google.com': 'Google',
  'apple.com': 'Apple',
};

function StatusLine({ status, lastSync }: { status: SyncStatus; lastSync: number | null }) {
  const Icon = status === 'error' ? CloudAlert : status === 'syncing' ? RefreshCw : CloudCheck;
  const color = status === 'error' ? COLORS.chilli : status === 'syncing' ? COLORS.grey : COLORS.leaf;
  const text =
    status === 'error'
      ? t('Could not back up. Check your internet connection.')
      : status === 'syncing'
        ? t('Backing up…')
        : lastSync
          ? t('Backed up at {time}', { time: hhmm(lastSync) })
          : t('Backed up');
  return (
    <View style={styles.status} accessibilityLiveRegion="polite">
      <Icon size={18} color={color} />
      <Text style={[styles.statusText, { color }]}>{text}</Text>
    </View>
  );
}

function SignedIn({ user }: { user: AccountUser }) {
  const status = useAccount((s) => s.status);
  const lastSync = useAccount((s) => s.lastSync);
  const showToast = useUiStore((s) => s.showToast);
  const [busy, setBusy] = useState(false);
  const label = user.name || user.email || t('Your account');
  const via = PROVIDER[user.provider];

  const backUp = async () => {
    setBusy(true);
    try {
      await syncNow();
      showToast(t('Backed up'));
    } catch (e) {
      showToast(accountErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const signOut = () =>
    Alert.alert(t('Sign out?'), t('Your meals stay on this phone. Sign in again any time to keep backing up.'), [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: t('Sign out'),
        onPress: () => {
          signOutAccount()
            .then(() => showToast(t('Signed out')))
            .catch((e) => showToast(accountErrorMessage(e)));
        },
      },
    ]);

  const remove = () =>
    Alert.alert(
      t('Delete your account?'),
      t('This deletes your account and your backup for good. The meals on this phone are kept.'),
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Delete'),
          style: 'destructive',
          onPress: () => {
            setBusy(true);
            deleteAccount()
              .then(() => showToast(t('Account deleted')))
              .catch((e) => Alert.alert(t('Could not delete'), accountErrorMessage(e)))
              .finally(() => setBusy(false));
          },
        },
      ],
    );

  return (
    <>
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{label.slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="label" numberOfLines={1}>
            {label}
          </Text>
          <Text variant="caption" numberOfLines={1} style={{ marginTop: 2 }}>
            {via ? t('Signed in with {provider}', { provider: via }) : user.email}
          </Text>
        </View>
      </View>

      <StatusLine status={status} lastSync={lastSync} />
      <Text variant="hint" style={{ marginTop: 6 }}>
        {t('Saved meals, plans, logged meals, your recipes and settings are backed up automatically. Recipe photos stay on this phone.')}
      </Text>

      <Button
        label={t('Back up now')}
        kind="muted"
        onPress={() => void backUp()}
        disabled={busy || status === 'syncing'}
        icon={(c) => <CloudUpload size={18} color={c} />}
        style={{ marginTop: 20 }}
      />
      <Button label={t('Sign out')} kind="text" onPress={signOut} disabled={busy} icon={(c) => <LogOut size={18} color={c} />} style={{ marginTop: 6 }} />

      <Pressable onPress={remove} disabled={busy} accessibilityRole="button" hitSlop={8} style={styles.delete}>
        <Text style={styles.deleteText}>{t('Delete account')}</Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6 },
  pad: { paddingHorizontal: 20, paddingBottom: 40 },
  center: { textAlign: 'center' },
  hero: { alignItems: 'center', paddingTop: 16, paddingBottom: 24 },
  heroIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: COLORS.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  apple: { width: '100%', height: 52 },
  g: { fontFamily: FONTS.headBold, fontSize: 18, color: COLORS.brand },
  or: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 18 },
  orLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: COLORS.line },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: COLORS.white,
    fontFamily: FONTS.body,
    fontSize: 16,
    color: COLORS.ink,
  },
  error: { fontFamily: FONTS.bodyMedium, fontSize: 14, color: COLORS.chilli, marginTop: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.brand, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: FONTS.headBold, fontSize: 22, color: COLORS.white },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 20 },
  statusText: { fontFamily: FONTS.bodySemi, fontSize: 15 },
  delete: { alignSelf: 'center', marginTop: 28, padding: 6 },
  deleteText: { fontFamily: FONTS.bodySemi, fontSize: 14, color: COLORS.chilli },
});
