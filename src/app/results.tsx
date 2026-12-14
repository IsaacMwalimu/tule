import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/components/Button';
import { Chip, ChipRow } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { MealRow } from '@/components/MealRow';
import { Text } from '@/components/Text';
import { BUDGETS, COLORS, DIETS, MEAL_TYPES, MOODS, TIMES } from '@/data/constants';
import type { FindFilters, ResultsMode } from '@/data/types';
import { t } from '@/lib/i18n';
import { countMatches, filterSummary, groupShort, listJoin, rank } from '@/lib/match';
import { useAppStore, useUiStore } from '@/lib/store';
import { useWeek } from '@/lib/useWeek';

const label = {
  type: (id: FindFilters['type']) => MEAL_TYPES.find((x) => x.id === id)?.label ?? t('Any'),
  mood: (id: FindFilters['moods'][number]) => MOODS.find((m) => m.id === id)!.label,
  budget: (id: FindFilters['budget']) => BUDGETS.find((b) => b.id === id)!.label,
  time: (id: FindFilters['time']) => TIMES.find((x) => x.id === id)!.label,
  diet: (id: (typeof DIETS)[number]['id']) => DIETS.find((d) => d.id === id)!.label,
};

export default function Results() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode: ResultsMode = params.mode === 'balance' || params.mode === 'kenyan' ? params.mode : 'find';
  const f = useUiStore((s) => s.find);
  const setFind = useUiStore((s) => s.setFind);
  const settings = useAppStore((s) => s.settings);
  const wk = useWeek();

  const list = useMemo(() => rank(mode, f, settings, wk), [mode, f, settings, wk]);

  const title = { find: t('Your meals'), balance: t('Balance my week'), kenyan: t('Kenyan dishes') }[mode];
  const sub =
    mode === 'find'
      ? filterSummary(f, settings, label)
      : mode === 'balance'
        ? wk.missing.length
          ? t('Meals with {groups}, skipping what you ate today and yesterday', { groups: listJoin(wk.missing.map(groupShort)) })
          : ''
        : t('Dishes from across Kenya');

  // Empty state: suggest the single change that brings meals back.
  const fixes = useMemo(() => {
    if (mode !== 'find' || list.length) return [];
    const out: { key: string; label: string; patch: Partial<FindFilters> }[] = [];
    const tryIt = (key: string, text: string, patch: Partial<FindFilters>) => {
      const n = countMatches({ ...f, ...patch }, settings);
      if (n) out.push({ key, label: `${text} · ${n}`, patch });
    };
    if (f.budget !== 'any') tryIt('budget', t('Any budget'), { budget: 'any' });
    if (f.time !== 'any') tryIt('time', t('Any cook time'), { time: 'any' });
    if (f.moods.length) tryIt('moods', t('Clear moods'), { moods: [] });
    if (f.type !== 'any') tryIt('type', t('Any meal, not just {slot}', { slot: label.type(f.type).toLowerCase() }), { type: 'any' });
    return out;
  }, [mode, list.length, f, settings]);

  const header = (
    <View style={{ paddingBottom: list.length ? 10 : 0 }}>
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      {sub ? (
        <Text variant="hint" style={{ marginTop: 4 }}>
          {sub}
        </Text>
      ) : null}
      {list.length ? (
        <Text variant="caption" style={{ marginTop: 4 }}>
          {list.length === 1 ? t('1 meal, best first') : t('{n} meals, best first', { n: list.length })}
        </Text>
      ) : null}
    </View>
  );

  const empty =
    mode === 'find' ? (
      <EmptyState
        title={t('Nothing fits all of that')}
        body={fixes.length ? t('Try changing one thing:') : t('Try going back and choosing fewer filters.')}
      >
        <ChipRow>
          {fixes.map((x) => (
            <Chip key={x.key} label={x.label} onPress={() => setFind(x.patch)} />
          ))}
        </ChipRow>
        {settings.diets.length ? (
          <Text variant="caption" style={{ marginTop: 16, textAlign: 'center' }}>
            {t('Your diet settings ({diets}) also apply. Change them in Settings.', { diets: settings.diets.map(label.diet).join(', ') })}
          </Text>
        ) : null}
      </EmptyState>
    ) : (
      <EmptyState title={t('Your week looks balanced')} body={t('Nothing is missing right now. Log a few more meals and check back.')} />
    );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topbar}>
        <IconButton onPress={() => router.back()} accessibilityLabel={t('Back')}>
          <ArrowLeft size={20} color={COLORS.ink} />
        </IconButton>
      </View>
      <FlatList
        data={list}
        keyExtractor={(x) => x.meal.id}
        renderItem={({ item, index }) => <MealRow meal={item.meal} reason={item.reason} best={index === 0} />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerStyle={styles.pad}
        initialNumToRender={8}
        windowSize={7}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  topbar: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6 },
  pad: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 40 },
});
