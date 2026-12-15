import { BricolageGrotesque_600SemiBold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { Onest_400Regular, Onest_500Medium, Onest_600SemiBold } from '@expo-google-fonts/onest';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { Toast } from '@/components/Toast';
import { COLORS } from '@/data/constants';
import { useAccountSession } from '@/lib/account';
import { applyReminder, useReminderResponses } from '@/lib/reminders';
import { shareToday } from '@/lib/shareToday';
import { useAppStore, useHydrated } from '@/lib/store';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_800ExtraBold,
    Onest_400Regular,
    Onest_500Medium,
    Onest_600SemiBold,
  });
  const hydrated = useHydrated();
  const onboarded = useAppStore((s) => s.onboarded);
  // Remount the screens when the language changes so every t() call re-reads it.
  const lang = useAppStore((s) => s.settings.lang);
  const ready = (fontsLoaded || !!fontError) && hydrated;
  // Optional account: restore and back up once saved data has loaded.
  useAccountSession(hydrated);

  // Seed the sample week once, after saved data has loaded.
  useEffect(() => {
    if (!hydrated) return;
    useAppStore.getState().seedSample();
    // Refresh a reminder set by an older version so it gets the "Send on WhatsApp" button.
    const r = useAppStore.getState().settings.reminder;
    if (r.on) void applyReminder(r).catch(() => {});
  }, [hydrated]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // Daily reminder: "Send on WhatsApp" opens WhatsApp with today's meals; a plain tap opens the plan.
  useReminderResponses((send) => {
    if (send) void shareToday();
    else if (useAppStore.getState().plan) router.push('/plan');
  }, ready && onboarded);

  if (!ready) return null;

  return (
    <>
      <StatusBar style="dark" />
      <Stack key={lang} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: COLORS.cream } }}>
        {/* Name the redirects: without redirectTo the router falls back to the first open screen
            alphabetically, which sent new visitors to "account" instead of "onboarding". */}
        <Stack.Protected guard={onboarded} redirectTo="/onboarding">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="results" />
          <Stack.Screen name="meal/[id]" />
          <Stack.Screen name="plan" />
          <Stack.Screen name="shopping" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="prices" />
          <Stack.Screen name="recipe" />
          <Stack.Screen name="about" />
        </Stack.Protected>
        <Stack.Protected guard={!onboarded} redirectTo="/">
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        {/* Open before and after onboarding, so a new phone can sign in and restore. */}
        <Stack.Screen name="account" />
      </Stack>
      <Toast />
    </>
  );
}
