import { router } from 'expo-router';
import { ArrowLeft, Bell, BookOpen, ChevronRight, CloudUpload, Info, Plus, Tag } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/components/Button';
import { Chip, ChipRow } from '@/components/Chip';
import { DietSettings } from '@/components/DietSettings';
import { Section } from '@/components/Layout';
import { Segmented } from '@/components/Segmented';
import { Stepper } from '@/components/Stepper';
import { Text } from '@/components/Text';
import { Toggle } from '@/components/Toggle';
import { COLORS, FONTS, LANGS } from '@/data/constants';
import type { Lang } from '@/data/types';
import { firebaseReady, useAccount } from '@/lib/account';
import { shortDate } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { applyReminder, remindersSupported } from '@/lib/reminders';
import { useAppStore, useUiStore } from '@/lib/store';

const REMINDER_TIMES = [
  { hour: 7, minute: 0 },
  { hour: 12, minute: 0 },
  { hour: 17, minute: 0 },
  { hour: 19, minute: 0 },
];
const hhmm = (h: number, m: number) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

function LinkRow({ Icon, title, sub, onPress }: { Icon: typeof Tag; title: string; sub?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.link, pressed && { opacity: 0.7 }]}>
      <View style={styles.ib}>
        <Icon size={18} color={COLORS.brand} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="label">{title}</Text>
        {sub ? (
          <Text variant="caption" style={{ marginTop: 1 }}>
            {sub}
          </Text>
        ) : null}
      </View>
      <ChevronRight size={18} color={COLORS.grey} />
    </Pressable>
  );
}

export default function SettingsScreen() {
  const settings = useAppStore((s) => s.settings);
  const account = useAccount((s) => s.user);
  const custom = useAppStore((s) => s.customMeals);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const setHousehold = useAppStore((s) => s.setHousehold);
  const setReminder = useAppStore((s) => s.setReminder);
  const toggleDiet = useAppStore((s) => s.toggleDiet);
  const toggleKenyanFirst = useAppStore((s) => s.toggleKenyanFirst);
  const showToast = useUiStore((s) => s.showToast);
  const [blocked, setBlocked] = useState(false);

  const ownPrices = Object.keys(settings.prices).length;
  const r = settings.reminder;

  const updateReminder = async (next: typeof r) => {
    setReminder(next);
    const ok = await applyReminder(next);
    setBlocked(next.on && !ok);
    if (next.on && ok) showToast(t('Reminder set for {time} every day', { time: hhmm(next.hour, next.minute) }));
  };

  const changeLang = (lang: Lang) => {
    if (lang === settings.lang) return;
    setLanguage(lang);
    // The app remounts in the new language; reschedule so the reminder text matches, then come back here.
    void applyReminder({ ...settings.reminder });
    setTimeout(() => router.push('/settings'), 60);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topbar}>
        <IconButton onPress={() => router.back()} accessibilityLabel={t('Back')}>
          <ArrowLeft size={20} color={COLORS.ink} />
        </IconButton>
        <Text variant="section" accessibilityRole="header" style={{ fontSize: 20 }}>
          {t('Settings')}
        </Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={styles.pad}>
        {firebaseReady ? (
          <Section title={t('Account')} style={{ marginTop: 8 }}>
            <LinkRow
              Icon={CloudUpload}
              title={t('Account & backup')}
              sub={account ? t('Signed in as {name}', { name: account.name || account.email || '' }) : t('Sign in to back up your meals')}
              onPress={() => router.push('/account')}
            />
          </Section>
        ) : null}
        <Section title={t('Language')} style={{ marginTop: 8 }}>
          <Segmented options={LANGS} value={settings.lang} onChange={changeLang} />
          <Text variant="caption" style={{ marginTop: 8 }}>
            {t('Screens and buttons change language. Recipe steps stay in English for now.')}
          </Text>
        </Section>

        <Section title={t('Your household')}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text variant="label">{t('People you cook for')}</Text>
              <Text variant="caption" style={{ marginTop: 2 }}>
                {t('Shopping amounts and plan totals are for this many people. Meal prices stay per person.')}
              </Text>
            </View>
            <Stepper value={settings.household} onChange={setHousehold} label={t('People you cook for')} />
          </View>
        </Section>

        <Section title={t('Diet')}>
          <DietSettings
            diets={settings.diets}
            kenyanFirst={settings.kenyanFirst}
            onToggleDiet={toggleDiet}
            onToggleKenyan={toggleKenyanFirst}
          />
        </Section>

        <Section title={t('Prices')}>
          <LinkRow
            Icon={Tag}
            title={t('My prices')}
            sub={
              ownPrices
                ? t('Your prices for {n} foods · updated {date}', {
                    n: ownPrices,
                    date: settings.pricesUpdated ? shortDate(settings.pricesUpdated) : '—',
                  })
                : t('Using typical Nairobi prices. Set what you pay.')
            }
            onPress={() => router.push('/prices')}
          />
        </Section>

        <Section title={t('Daily reminder')}>
          {remindersSupported ? (
            <>
              <View style={styles.row}>
                <Bell size={18} color={COLORS.brand} />
                <Text variant="label" style={{ flex: 1 }}>
                  {t('Remind me to plan a meal')}
                </Text>
                <Toggle value={r.on} onValueChange={(on) => updateReminder({ ...r, on })} accessibilityLabel={t('Daily reminder')} />
              </View>
              {r.on ? (
                <ChipRow>
                  {REMINDER_TIMES.map((x) => (
                    <Chip
                      key={hhmm(x.hour, x.minute)}
                      label={hhmm(x.hour, x.minute)}
                      selected={r.hour === x.hour && r.minute === x.minute}
                      onPress={() => updateReminder({ on: true, ...x })}
                    />
                  ))}
                </ChipRow>
              ) : null}
              <Text variant="caption" style={{ marginTop: 8 }}>
                {blocked
                  ? t('Notifications are turned off for Tule. Allow them in your phone settings.')
                  : t('One quiet notification a day, made on your phone. Tap "Send on WhatsApp" on it to send today’s meals to your family.')}
              </Text>
            </>
          ) : (
            <Text variant="caption">{t('Reminders work in the phone app, not in the browser.')}</Text>
          )}
        </Section>

        <Section title={t('My recipes')}>
          {custom.map((m) => (
            <LinkRow key={m.id} Icon={BookOpen} title={m.name} sub={t('Tap to edit')} onPress={() => router.push({ pathname: '/recipe', params: { id: m.id } })} />
          ))}
          <LinkRow Icon={Plus} title={t('Add a recipe')} sub={t('Your own dish, with a photo if you like')} onPress={() => router.push('/recipe')} />
        </Section>

        <Section title={t('About')}>
          <LinkRow Icon={Info} title={t('About Tule and sources')} sub={t('Nutrition guidance, prices, photos, privacy')} onPress={() => router.push('/about')} />
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6 },
  pad: { paddingHorizontal: 20, paddingBottom: 40 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  ib: { width: 36, height: 36, borderRadius: 10, backgroundColor: COLORS.brandSoft, alignItems: 'center', justifyContent: 'center' },
  hint: { fontFamily: FONTS.body },
});
