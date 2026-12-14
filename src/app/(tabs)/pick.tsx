import { router, useLocalSearchParams } from 'expo-router';
import { Shuffle } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StickyHeader } from '@/components/Layout';
import { AccessibilityInfo, Animated, Easing, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { MealMeta } from '@/components/MealRow';
import { Plate } from '@/components/Plate';
import { Segmented } from '@/components/Segmented';
import { Text } from '@/components/Text';
import { COLORS, FONTS, MEAL_TYPES } from '@/data/constants';
import { getMeal } from '@/data/meals';
import type { MealType } from '@/data/types';
import { defaultMealType } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { pickPool, score } from '@/lib/match';
import { useAppStore, useUiStore } from '@/lib/store';
import { useWeek } from '@/lib/useWeek';

/** Hook: true when the user has asked the OS to reduce motion. */
function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

export default function Pick() {
  const { go } = useLocalSearchParams<{ go?: string }>();
  const settings = useAppStore((s) => s.settings);
  const have = useUiStore((s) => s.find.have);
  const wk = useWeek();
  const reduced = useReducedMotion();

  const [type, setType] = useState<MealType>(defaultMealType());
  const [id, setId] = useState<string | null>(null);
  const spin = useRef(new Animated.Value(1)).current;

  const pick = useCallback(
    (forType: MealType, current: string | null) => {
      const pool = pickPool(forType, settings).filter((m) => m.id !== current);
      if (!pool.length) {
        setId(null);
        return;
      }
      setId(pool[Math.floor(Math.random() * pool.length)].id);
      if (reduced) {
        spin.setValue(1);
      } else {
        spin.setValue(0);
        Animated.timing(spin, { toValue: 1, duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
      }
    },
    [settings, reduced, spin],
  );

  // First visit picks straight away.
  useEffect(() => {
    if (!id) pick(type, null);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // "Pick for me" on Home: reset to the current meal time and pick again.
  useEffect(() => {
    if (!go) return;
    const now = defaultMealType();
    setType(now);
    pick(now, id);
  }, [go]); // eslint-disable-line react-hooks/exhaustive-deps

  const meal = id ? getMeal(id) : undefined;
  const poolEmpty = pickPool(type, settings).length === 0;
  const reason = meal ? score(meal, { type, moods: [], budget: 'any', time: 'any', have }, settings, wk).reason : '';

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['-720deg', '0deg'] });
  const scale = spin.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] });
  const reveal = spin.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0, 1] });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.pad} stickyHeaderIndices={[0]}>
        <StickyHeader>
          <Text variant="title" accessibilityRole="header">
            {t('Pick for me')}
          </Text>
        </StickyHeader>
        <Text variant="hint" style={{ marginTop: 4, marginBottom: 12 }}>
          {t('A random meal that fits your settings.')}
        </Text>
        <Segmented
          options={MEAL_TYPES}
          value={type}
          onChange={(next) => {
            setType(next);
            pick(next, null);
          }}
        />

        <View style={styles.stage}>
          {poolEmpty ? (
            <>
              <Plate look={[]} seed="empty" size={200} />
              <Text style={styles.name}>{t('Nothing to pick')}</Text>
              <Text variant="lead" style={{ textAlign: 'center', marginTop: 6 }}>
                {t('No {slot} meals fit your diet settings. Try another meal.', { slot: MEAL_TYPES.find((x) => x.id === type)!.label.toLowerCase() })}
              </Text>
            </>
          ) : meal ? (
            <>
              <Animated.View style={{ transform: [{ rotate }, { scale }] }}>
                <Plate meal={meal} size={220} />
              </Animated.View>
              <Animated.View style={{ opacity: reveal, alignItems: 'center' }} accessibilityLiveRegion="polite">
                <Text style={styles.name}>{meal.name}</Text>
                <View style={{ marginTop: 6 }}>
                  <MealMeta meal={meal} center />
                </View>
                <Text style={styles.reason}>{reason}</Text>
              </Animated.View>
            </>
          ) : null}
        </View>

        {meal && !poolEmpty ? (
          <View style={{ gap: 10, marginTop: 18 }}>
            <Button label={t('See how to make it')} onPress={() => router.push({ pathname: '/meal/[id]', params: { id: meal.id } })} />
            <Button label={t('Pick another')} kind="secondary" onPress={() => pick(type, id)} icon={(c) => <Shuffle size={18} color={c} />} />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  pad: { paddingHorizontal: 20, paddingBottom: 28 },
  stage: { alignItems: 'center', paddingTop: 28, paddingBottom: 8 },
  name: { fontFamily: FONTS.headBold, fontSize: 26, lineHeight: 31, letterSpacing: -0.5, color: COLORS.ink, marginTop: 18, textAlign: 'center' },
  reason: { fontFamily: FONTS.bodyMedium, fontSize: 13, lineHeight: 18, color: COLORS.leaf, marginTop: 8, textAlign: 'center' },
});
