import { router } from 'expo-router';
import { CalendarRange, Plus, X } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { List, StickyHeader } from '@/components/Layout';
import { MealRow } from '@/components/MealRow';
import { Plate } from '@/components/Plate';
import { Text } from '@/components/Text';
import { COLORS, FONTS, FOOD_GROUPS, MEAL_TYPES } from '@/data/constants';
import { getMeal } from '@/data/meals';
import type { MealType } from '@/data/types';
import { addDays, dayLabel, today } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { balanceSuggestions, groupShort, listJoin, type GroupStatusId } from '@/lib/match';
import { useAppStore, useUiStore } from '@/lib/store';
import { useWeek } from '@/lib/useWeek';

const statusColor: Record<GroupStatusId, string> = {
  low: COLORS.ink,
  almost: COLORS.brand,
  good: COLORS.leaf,
  alot: COLORS.grey,
  na: COLORS.grey,
};
const fillColor: Record<GroupStatusId, string> = {
  low: COLORS.brand,
  almost: COLORS.brand,
  good: COLORS.leaf,
  alot: COLORS.grey,
  na: COLORS.line,
};

export default function Week() {
  const log = useAppStore((s) => s.log);
  const settings = useAppStore((s) => s.settings);
  const clearSample = useAppStore((s) => s.clearSample);
  const plan = useAppStore((s) => s.plan);
  const showToast = useUiStore((s) => s.showToast);
  const wk = useWeek();
  const td = today();
  const hasSample = log.some((e) => e.sample);
  const sugg = useMemo(() => balanceSuggestions(settings, wk), [settings, wk]);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(td, -i)), [td]);

  let summary: string;
  if (!wk.entries) summary = t('Nothing logged this week yet. Tap "I ate this" on any meal to start.');
  else {
    const a =
      wk.top && wk.top.n >= 3
        ? t("You've had {meal} {n} times.", { meal: wk.top.meal.name.toLowerCase(), n: wk.top.n })
        : t('Good variety this week.');
    const b = wk.low.length
      ? t("You're low on {groups}.", { groups: listJoin(wk.low.map(groupShort)) })
      : wk.missing.length
        ? t("You're nearly there on {groups}.", { groups: listJoin(wk.missing.map(groupShort)) })
        : t('Your week looks balanced.');
    summary = `${a} ${b}`;
  }

  const addFor = (slot: MealType) =>
    router.navigate({ pathname: '/find', params: { type: slot, section: 'type', t: String(Date.now()) } });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.pad} stickyHeaderIndices={[0]}>
        <StickyHeader contentStyle={styles.hdr}>
          <Text variant="title" accessibilityRole="header">
            {t('Your week')}
          </Text>
          {hasSample ? (
            <Pressable
              onPress={() => {
                clearSample();
                showToast(t('Sample week cleared'));
              }}
              accessibilityRole="button"
              hitSlop={8}
              style={styles.link}
            >
              <X size={16} color={COLORS.brand} />
              <Text style={styles.linkText}>{t('Clear sample')}</Text>
            </Pressable>
          ) : null}
        </StickyHeader>
        {hasSample ? (
          <Text variant="hint" style={{ marginTop: 4 }}>
            {t('This is a sample week so you can see how it works.')}
          </Text>
        ) : null}

        <View style={styles.summary}>
          <Text style={styles.summaryText}>{summary}</Text>
        </View>

        <Button
          label={plan ? (plan.kind === 'week' ? t('Open my week plan') : t('Open my month plan')) : t('Plan your week or month')}
          kind="secondary"
          icon={(c) => <CalendarRange size={18} color={c} />}
          onPress={() => router.push('/plan')}
          style={{ marginTop: 12 }}
        />

        <Text variant="section" style={{ marginTop: 28 }} accessibilityRole="header">
          {t('Food groups, last 7 days')}
        </Text>
        <Text variant="hint" style={{ marginTop: 2, marginBottom: 4 }}>
          {t("Counts meals that included each group. Targets follow Kenya's 2017 dietary guidelines and are general guidance, not medical advice.")}
        </Text>
        {FOOD_GROUPS.map((g) => {
          const n = wk.counts[g.id];
          const st = wk.status[g.id];
          const max = g.target * 1.5;
          const w = (Math.min(n, max) / max) * 100;
          return (
            <View key={g.id} style={styles.grp} accessible accessibilityLabel={`${g.label}: ${st.label}. ${t('{n} this week, target {target} a week.', { n, target: g.target })}`}>
              <View style={styles.grpTop}>
                <Text variant="label">{g.label}</Text>
                <Text style={[styles.status, { color: statusColor[st.id] }]}>{st.label}</Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${w}%`, backgroundColor: fillColor[st.id] }]} />
                <View style={[styles.mark, { left: `${100 / 1.5}%` }]} />
              </View>
              <Text variant="caption">
                {t('{n} this week · target {target} a week', { n, target: g.target })} · {g.eg}
              </Text>
            </View>
          );
        })}

        {sugg.length ? (
          <>
            <Text variant="section" style={{ marginTop: 28, marginBottom: 8 }} accessibilityRole="header">
              {t('Suggested to balance your week')}
            </Text>
            <List>
              {sugg.map((x) => (
                <MealRow key={x.meal.id} meal={x.meal} reason={x.reason} />
              ))}
            </List>
          </>
        ) : null}

        <Text variant="section" style={{ marginTop: 28, marginBottom: 10 }} accessibilityRole="header">
          {t('Day by day')}
        </Text>
        <View style={styles.gridHead}>
          <View style={styles.dayCol} />
          {MEAL_TYPES.map((s) => (
            <Text key={s.id} variant="caption" style={styles.headCell}>
              {s.label}
            </Text>
          ))}
        </View>
        {days.map((d) => (
          <View key={d} style={styles.gridRow}>
            <Text style={[styles.dayLabel, d === td && styles.today]}>{dayLabel(d)}</Text>
            {MEAL_TYPES.map((s) => {
              const e = log.find((x) => x.date === d && x.slot === s.id);
              const m = e ? getMeal(e.mealId) : undefined;
              return (
                <View key={s.id} style={styles.cell}>
                  {m ? (
                    <Pressable
                      onPress={() => router.push({ pathname: '/meal/[id]', params: { id: m.id } })}
                      accessibilityRole="button"
                      accessibilityLabel={`${dayLabel(d)} ${s.label}: ${m.name}`}
                    >
                      <Plate meal={m} size={38} />
                    </Pressable>
                  ) : d === td ? (
                    <Pressable onPress={() => addFor(s.id)} accessibilityRole="button" accessibilityLabel={t('Find {slot}', { slot: s.label.toLowerCase() })} style={styles.add}>
                      <Plus size={16} color={COLORS.brand} />
                    </Pressable>
                  ) : (
                    <View style={styles.dot} />
                  )}
                </View>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  pad: { paddingHorizontal: 20, paddingBottom: 28 },
  hdr: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  linkText: { fontFamily: FONTS.bodySemi, fontSize: 14, color: COLORS.brand },
  summary: { backgroundColor: COLORS.brandSoft, borderRadius: 16, paddingVertical: 16, paddingHorizontal: 18, marginTop: 16 },
  summaryText: { fontFamily: FONTS.head, fontSize: 19, lineHeight: 25, color: COLORS.brandDeep },
  grp: { paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.line },
  grpTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  status: { fontFamily: FONTS.bodySemi, fontSize: 13 },
  track: { height: 8, borderRadius: 4, backgroundColor: COLORS.line, marginTop: 8, marginBottom: 6 },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 4 },
  mark: { position: 'absolute', top: -3, bottom: -3, width: 2, borderRadius: 1, backgroundColor: COLORS.ink },
  gridHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  dayCol: { width: 84 },
  headCell: { flex: 1, textAlign: 'center' },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  dayLabel: { width: 84, fontFamily: FONTS.bodyMedium, fontSize: 13, color: COLORS.ink },
  today: { fontFamily: FONTS.bodySemi, color: COLORS.brand },
  cell: { flex: 1, height: 40, alignItems: 'center', justifyContent: 'center' },
  add: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.line },
});
