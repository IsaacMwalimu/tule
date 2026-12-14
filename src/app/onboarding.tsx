import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { DietSettings } from '@/components/DietSettings';
import { Logo } from '@/components/Logo';
import { Plate } from '@/components/Plate';
import { Segmented } from '@/components/Segmented';
import { Stepper } from '@/components/Stepper';
import { Text } from '@/components/Text';
import { COLORS, LANGS } from '@/data/constants';
import type { DietId } from '@/data/types';
import { firebaseReady } from '@/lib/account';
import { t } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';

/** First launch only. Choices are saved permanently and can be changed in Settings. */
export default function Onboarding() {
  const [diets, setDiets] = useState<DietId[]>([]);
  const [kenyanFirst, setKenyanFirst] = useState(true);
  const lang = useAppStore((s) => s.settings.lang);
  const household = useAppStore((s) => s.settings.household);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const setHousehold = useAppStore((s) => s.setHousehold);
  const complete = useAppStore((s) => s.completeOnboarding);

  const toggleDiet = (d: DietId) => setDiets((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]));

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.wrap}>
        <View style={styles.top}>
          <Logo />
          <View style={{ width: 190 }}>
            <Segmented options={LANGS} value={lang} onChange={setLanguage} />
          </View>
        </View>
        <View style={styles.plate}>
          <Plate
            look={[
              ['mound', '#F1EAD6'],
              ['stew', '#7E4426'],
              ['greens', '#3E7B3B'],
            ]}
            seed="karibu"
            size={132}
          />
        </View>
        <Text variant="display" accessibilityRole="header">
          {t('Karibu. Any diet we should know about?')}
        </Text>
        <Text variant="lead" style={{ marginTop: 10, marginBottom: 22 }}>
          {t("We'll only suggest meals that fit. You can change this any time in Settings.")}
        </Text>
        <DietSettings
          diets={diets}
          kenyanFirst={kenyanFirst}
          onToggleDiet={toggleDiet}
          onToggleKenyan={() => setKenyanFirst((v) => !v)}
        />
        <View style={styles.household}>
          <View style={{ flex: 1 }}>
            <Text variant="label">{t('How many people do you cook for?')}</Text>
            <Text variant="caption" style={{ marginTop: 2 }}>
              {t('Used for shopping amounts and plan costs.')}
            </Text>
          </View>
          <Stepper value={household} onChange={setHousehold} label={t('People you cook for')} />
        </View>
        <View style={styles.actions}>
          <Button label={t('Continue')} onPress={() => complete({ diets, kenyanFirst })} />
          <Button label={t('Skip for now')} kind="text" onPress={() => complete()} style={{ marginTop: 4 }} />
        </View>
        {firebaseReady ? (
          <Button
            label={t('Used Tule before? Sign in to restore')}
            kind="text"
            onPress={() => router.push('/account')}
            style={{ marginTop: 8 }}
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  wrap: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 24, paddingBottom: 16 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  plate: { marginTop: 24, marginBottom: 20 },
  household: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  actions: { marginTop: 'auto', paddingTop: 28 },
});
