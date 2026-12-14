import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Extends app.json. The Google sign-in plugin needs the reversed iOS client ID from Firebase
 * (GoogleService-Info.plist → REVERSED_CLIENT_ID), so it is only added once that is set.
 * Without it the app still builds; Google sign-in is simply not offered.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const plugins = [...(config.plugins ?? [])];
  const iosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME;
  if (iosUrlScheme) plugins.push(['@react-native-google-signin/google-signin', { iosUrlScheme }]);
  return { ...config, name: config.name ?? 'Tule', slug: config.slug ?? 'tule', plugins };
};
