import { router } from 'expo-router';
import { ArrowLeft, Check, ListChecks, MessageCircle, Recycle, Shuffle } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, IconButton } from '@/components/Button';
import { Chip, ChipRow } from '@/components/Chip';
import { Section } from '@/components/Layout';
import { Plate } from '@/components/Plate';
import { Segmented } from '@/components/Segmented';
import { Text } from '@/components/Text';
import { Toggle } from '@/components/Toggle';
import { COLORS, DAILY_BUDGETS, DIETS, FONTS, FOOD_GROUPS, MEAL_TYPES, PLAN_KINDS } from '@/data/constants';
import { getMeal } from '@/data/meals';
import type { DailyBudgetId, MealType, Plan, PlanKind } from '@/data/types';
import { costOf } from '@/lib/cost';
import { addDays, dayLabel, rangeLabel, today } from '@/lib/dates';
import { locale, t } from '@/lib/i18n';
import { groupShort, listJoin } from '@/lib/match';
import { blockCount, blockDays, blockForDate, blockSummary, cheapestWeek, generatePlan } from '@/lib/planner';
import { shareToday } from '@/lib/shareToday';
import { useAppStore, useUiStore } from '@/lib/store';

const ksh = (n: number) => `KSh ${Math.round(n).toLocaleString(locale())}`;

export default function PlanScreen() {
  const plan = useAppStore((s) => s.plan);
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topbar}>
        <IconButton onPress={() => router.back()} accessibilityLabel={t('Back')}>
          <ArrowLeft size={20} color={COLORS.ink} />
        </IconButton>
      </View>
      {plan ? <PlanView plan={plan} /> : <PlanSetup />}
    </SafeAreaView>
  );
}

/* ---------------- Setup ---------------- */

type BudgetMode = 'daily' | 'weekly';

function PlanSetup() {
  const settings = useAppStore((s) => s.settings);
  const setPlan = useAppStore((s) => s.setPlan);
  const [kind, setKind] = useState<PlanKind>('week');
  const [startsTomorrow, setStartsTomorrow] = useState(false);
  const [slots, setSlots] = useState<MealType[]>(['breakfast', 'lunch', 'dinner']);
  const [mode, setMode] = useState<BudgetMode>('daily');
  const [budget, setBudget] = useState<DailyBudgetId>('any');
  const [weekText, setWeekText] = useState('');
  const [treat, setTreat] = useState(true);
  const [leftovers, setLeftovers] = useState(true);

  const toggleSlot = (s: MealType) =>
    setSlots((x) => (x.includes(s) ? (x.length > 1 ? x.filter((y) => y !== s) : x) : [...x, s]));

  const people = settings.household;
  const weekBudget = mode === 'weekly' ? Math.round(Number(weekText.replace(/[^\d]/g, '')) || 0) : 0;
  const perPersonDay = weekBudget ? weekBudget / 7 / people : 0;
  const days = PLAN_KINDS.find((k) => k.id === kind)!.days;
  const floor = cheapestWeek(slots, settings);
  const tooLow = weekBudget > 0 && weekBudget < floor;

  const make = () => {
    const start = startsTomorrow ? addDays(today(), 1) : today();
    setPlan(
      generatePlan(
        { kind, start, slots, budget: mode === 'daily' ? budget : 'any', treat, leftovers, weekBudget: weekBudget || null },
        settings,
      ),
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
      <Text variant="title" accessibilityRole="header">
        {t('Plan ahead')}
      </Text>
      <Text variant="lead" style={{ marginTop: 6 }}>
        {t("Tule plans balanced meals across the five food groups, keeps to your budget and doesn't repeat itself. You can swap any meal.")}
      </Text>

      <Section title={t('How far ahead?')} style={{ marginTop: 22 }}>
        <Segmented options={PLAN_KINDS.map((k) => ({ id: k.id, label: `${k.label} · ${k.hint}` }))} value={kind} onChange={setKind} />
      </Section>

      <Section title={t('Starting')}>
        <Segmented
          options={[
            { id: 'today', label: t('Today') },
            { id: 'tomorrow', label: t('Tomorrow') },
          ]}
          value={startsTomorrow ? 'tomorrow' : 'today'}
          onChange={(v) => setStartsTomorrow(v === 'tomorrow')}
        />
      </Section>

      <Section title={t('Which meals?')} hint={t('Pick the meals you want planned.')}>
        <ChipRow>
          {MEAL_TYPES.map((m) => (
            <Chip key={m.id} label={m.label} selected={slots.includes(m.id)} onPress={() => toggleSlot(m.id)} />
          ))}
        </ChipRow>
      </Section>

      <Section title={t('Budget')}>
        <Segmented
          options={[
            { id: 'daily', label: t('Per person a day') },
            { id: 'weekly', label: t('Household a week') },
          ]}
          value={mode}
          onChange={setMode}
        />
        {mode === 'daily' ? (
          <View style={{ marginTop: 12 }}>
            <ChipRow>
              {DAILY_BUDGETS.map((b) => (
                <Chip key={b.id} label={b.label} selected={budget === b.id} onPress={() => setBudget(b.id)} />
              ))}
            </ChipRow>
          </View>
        ) : (
          <View style={{ marginTop: 12 }}>
            <View style={styles.moneyRow}>
              <Text style={styles.ksh}>KSh</Text>
              <TextInput
                value={weekText}
                onChangeText={setWeekText}
                placeholder="3000"
                placeholderTextColor={COLORS.grey}
                keyboardType="number-pad"
                maxLength={7}
                accessibilityLabel={t('Weekly food budget in shillings')}
                style={styles.money}
              />
              <Text variant="hint">{t('a week')}</Text>
            </View>
            <Text variant="caption" style={{ marginTop: 6 }}>
              {weekBudget
                ? people === 1
                  ? t('For 1 person: about {amount} a day.', { amount: ksh(perPersonDay) })
                  : t('For {n} people: about {amount} per person a day.', { n: people, amount: ksh(perPersonDay) })
                : people === 1
                  ? t('For 1 person. Enter what you can spend on food each week.')
                  : t('For {n} people. Enter what you can spend on food each week.', { n: people })}
            </Text>
            {tooLow ? (
              <Text style={styles.warn} accessibilityLiveRegion="polite">
                {people === 1
                  ? t('That is below the cheapest plan Tule can make, about {floor} a week. Tule will pick the cheapest meals it can, or try fewer meals a day.', { floor: ksh(floor) })
                  : t('That is below the cheapest plan Tule can make for {n} people, about {floor} a week. Tule will pick the cheapest meals it can, or try fewer meals a day.', { n: people, floor: ksh(floor) })}
              </Text>
            ) : null}
          </View>
        )}
      </Section>

      <View style={[styles.switchRow, { marginTop: 24 }]}>
        <View style={{ flex: 1 }}>
          <Text weight="medium">{t('Cook once, eat twice')}</Text>
          <Text variant="caption" style={{ marginTop: 2 }}>
            {t("Stews and big pots at dinner become the next day's lunch. Saves time and money.")}
          </Text>
        </View>
        <Toggle value={leftovers} onValueChange={setLeftovers} accessibilityLabel={t('Cook once, eat twice')} />
      </View>
      <View style={[styles.switchRow, { borderTopWidth: 0 }]}>
        <View style={{ flex: 1 }}>
          <Text weight="medium">{t('One treat a week')}</Text>
          <Text variant="caption" style={{ marginTop: 2 }}>
            {t('Something special for Saturday.')}
          </Text>
        </View>
        <Toggle value={treat} onValueChange={setTreat} accessibilityLabel={t('One treat a week')} />
      </View>

      <Text variant="caption" style={{ marginTop: 14 }}>
        {people === 1 ? t('Planning for 1 person.') : t('Planning for {n} people.', { n: people })}{' '}
        {settings.diets.length
          ? t('Uses your diet settings: {diets}.', { diets: settings.diets.map((d) => DIETS.find((x) => x.id === d)!.label).join(', ') })
          : t('No diet settings.')}{' '}
        {settings.kenyanFirst ? t('Kenyan dishes come first.') : ''} {t('Change these in Settings.')}
      </Text>

      <Button label={kind === 'week' ? t('Make my week plan') : t('Make my month plan')} onPress={make} style={{ marginTop: 24 }} />
      <Text variant="caption" style={{ marginTop: 8, textAlign: 'center' }}>
        {t('{days} days · {n} meals a day', { days, n: slots.length })}
      </Text>
    </ScrollView>
  );
}

/* ---------------- Plan view ---------------- */

function PlanView({ plan }: { plan: Plan }) {
  const td = today();
  const log = useAppStore((s) => s.log);
  const logMeal = useAppStore((s) => s.logMeal);
  const swapInPlan = useAppStore((s) => s.swapInPlan);
  const setPlan = useAppStore((s) => s.setPlan);
  const showToast = useUiStore((s) => s.showToast);

  const blocks = blockCount(plan);
  const [block, setBlock] = useState(() => blockForDate(plan, td));
  const days = blockDays(plan, block);
  const settings = useAppStore((s) => s.settings);
  const summary = useMemo(() => blockSummary(plan, block, settings), [plan, block, settings]);
  const first = plan.days[0].date;
  const last = plan.days[plan.days.length - 1].date;

  const balanceLine = summary.light.length
    ? t('A little light on {groups}. Swap a meal or add a snack.', { groups: listJoin(summary.light.map(groupShort)) })
    : t('Covers all five food groups.');

  const budgetLine =
    summary.budget != null
      ? summary.cost <= summary.budget
        ? t('{left} left of your {budget} budget.', { left: ksh(summary.budget - summary.cost), budget: ksh(summary.budget) })
        : t('{over} over your {budget} budget. Swap a meal for a cheaper one.', {
            over: ksh(summary.cost - summary.budget),
            budget: ksh(summary.budget),
          })
      : '';

  const restart = () => {
    const title = t('Start a new plan?');
    const body = t('This replaces your current plan and its shopping list.');
    // Alert buttons don't work on the web, so use the browser's confirm dialog there.
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`${title}\n\n${body}`)) setPlan(null);
      return;
    }
    Alert.alert(title, body, [
      { text: t('Cancel'), style: 'cancel' },
      { text: t('New plan'), style: 'destructive', onPress: () => setPlan(null) },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text variant="title" accessibilityRole="header">
        {plan.kind === 'week' ? t('Your week plan') : t('Your month plan')}
      </Text>
      <Text variant="hint" style={{ marginTop: 4 }}>
        {rangeLabel(first, last)} · {plan.slots.map((s) => MEAL_TYPES.find((x) => x.id === s)!.label.toLowerCase()).join(', ')}
      </Text>

      {blocks > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.blocks} contentContainerStyle={styles.blocksInner}>
          {Array.from({ length: blocks }, (_, b) => {
            const d = blockDays(plan, b);
            return (
              <Chip
                key={b}
                label={`${t('Week {n}', { n: b + 1 })} · ${rangeLabel(d[0].date, d[d.length - 1].date)}`}
                selected={b === block}
                onPress={() => setBlock(b)}
              />
            );
          })}
        </ScrollView>
      ) : null}

      <View style={styles.summary}>
        <Text style={styles.summaryBig}>
          {t('{n} meals · about {cost}', { n: summary.meals, cost: ksh(summary.cost) })}
        </Text>
        <Text style={styles.summarySmall}>
          {summary.household > 1
            ? t('For {n} people, {perDay} a day on average.', { n: summary.household, perDay: ksh(summary.perDay) })
            : t('{perDay} a day on average.', { perDay: ksh(summary.perDay) })}{' '}
          {budgetLine} {balanceLine}
        </Text>
        <View style={styles.groupRow}>
          {FOOD_GROUPS.map((g) => {
            const st = summary.status[g.id];
            if (st.id === 'na') return null;
            const ok = st.id === 'good' || st.id === 'alot';
            return (
              <View key={g.id} style={styles.groupPill} accessible accessibilityLabel={`${g.label}: ${st.label}`}>
                {ok ? <Check size={12} color={COLORS.leaf} /> : null}
                <Text style={[styles.groupPillText, { color: ok ? COLORS.leaf : COLORS.brandDeep }]}>
                  {g.label}
                  {ok ? '' : ` · ${st.label.toLowerCase()}`}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      <Button
        label={t('Shopping list')}
        kind="secondary"
        icon={(c) => <ListChecks size={18} color={c} />}
        onPress={() => router.push({ pathname: '/shopping', params: { block: String(block) } })}
        style={{ marginTop: 14 }}
      />
      {plan.days.some((d) => d.date === td) ? (
        <Button
          label={t("Send today's meals on WhatsApp")}
          kind="text"
          icon={(c) => <MessageCircle size={18} color={c} />}
          onPress={() => void shareToday()}
          style={{ marginTop: 4 }}
        />
      ) : null}

      {days.map((d) => {
        const dayIndex = plan.days.indexOf(d);
        const isToday = d.date === td;
        return (
          <View key={d.date} style={{ marginTop: 26 }}>
            <Text variant="section" style={isToday ? { color: COLORS.brand } : null} accessibilityRole="header">
              {dayLabelLong(d.date)}
            </Text>
            <View style={styles.dayList}>
              {plan.slots.map((slot) => {
                const m = d.meals[slot] ? getMeal(d.meals[slot]!) : undefined;
                const slotLabel = MEAL_TYPES.find((x) => x.id === slot)!.label;
                const leftover = !!d.leftover?.[slot];
                if (!m) {
                  return (
                    <View key={slot} style={styles.prow}>
                      <Text variant="caption">{t('{slot}: nothing fits your settings', { slot: slotLabel })}</Text>
                    </View>
                  );
                }
                const logged = log.some((e) => e.date === d.date && e.slot === slot && e.mealId === m.id);
                return (
                  <View key={slot} style={styles.prow}>
                    <Pressable
                      onPress={() => router.push({ pathname: '/meal/[id]', params: { id: m.id } })}
                      accessibilityRole="button"
                      accessibilityLabel={`${slotLabel}: ${m.name}${leftover ? `, ${t('leftovers')}` : ''}, ${t('{n} shillings', { n: costOf(m) })}`}
                      style={({ pressed }) => [styles.prowMain, pressed && { opacity: 0.7 }]}
                    >
                      <Plate meal={m} size={48} />
                      <View style={{ flex: 1 }}>
                        <View style={styles.slotRow}>
                          <Text variant="caption" weight="semi" color={COLORS.brand}>
                            {slotLabel}
                            {m.treat ? ` · ${t('treat')}` : ''}
                          </Text>
                          {leftover ? (
                            <View style={styles.leftTag}>
                              <Recycle size={11} color={COLORS.leaf} />
                              <Text style={styles.leftTagText}>{t('leftovers')}</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.pname}>{m.name}</Text>
                        <Text variant="caption">
                          {leftover ? t("From last night's pot") : `${t('{n} min', { n: m.time })} · KSh ${costOf(m)}`}
                        </Text>
                      </View>
                    </Pressable>
                    {isToday ? (
                      logged ? (
                        <View style={styles.logged} accessible accessibilityLabel={t('Logged')}>
                          <Check size={14} color={COLORS.leaf} />
                          <Text style={[styles.smallBtnText, { color: COLORS.leaf }]}>{t('Logged')}</Text>
                        </View>
                      ) : (
                        <Pressable
                          onPress={() => {
                            logMeal(m.id, slot);
                            showToast(t("Logged to today's {slot}", { slot: slotLabel.toLowerCase() }));
                          }}
                          accessibilityRole="button"
                          accessibilityLabel={t('I ate {meal}', { meal: m.name })}
                          hitSlop={6}
                          style={styles.smallBtn}
                        >
                          <Text style={styles.smallBtnText}>{t('I ate this')}</Text>
                        </Pressable>
                      )
                    ) : null}
                    <Pressable
                      onPress={() => swapInPlan(dayIndex, slot)}
                      accessibilityRole="button"
                      accessibilityLabel={t('Swap {slot} on {day}', { slot: slotLabel.toLowerCase(), day: dayLabelLong(d.date) })}
                      hitSlop={6}
                      style={styles.swap}
                    >
                      <Shuffle size={18} color={COLORS.brand} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </View>
        );
      })}

      <Button label={t('Start a new plan')} kind="text" onPress={restart} style={{ marginTop: 24 }} />
    </ScrollView>
  );
}

/** "Yesterday", "Tomorrow", or "Wed 19". */
function dayLabelLong(date: string): string {
  if (date === addDays(today(), 1)) return t('Tomorrow');
  return dayLabel(date);
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  topbar: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6 },
  pad: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 40 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.line,
  },
  moneyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  warn: { marginTop: 8, fontFamily: FONTS.bodyMedium, fontSize: 13, lineHeight: 18, color: COLORS.chilli },
  ksh: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.grey },
  money: {
    width: 130,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    fontFamily: FONTS.bodyMedium,
    fontSize: 18,
    color: COLORS.ink,
  },
  blocks: { marginHorizontal: -20, marginTop: 16 },
  blocksInner: { paddingHorizontal: 20, gap: 8 },
  summary: { backgroundColor: COLORS.brandSoft, borderRadius: 16, padding: 16, marginTop: 16 },
  summaryBig: { fontFamily: FONTS.head, fontSize: 19, lineHeight: 25, color: COLORS.brandDeep },
  summarySmall: { fontFamily: FONTS.body, fontSize: 14, lineHeight: 20, color: COLORS.brandDeep, marginTop: 4 },
  groupRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  groupPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.white,
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  groupPillText: { fontFamily: FONTS.bodyMedium, fontSize: 12 },
  dayList: { marginTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.line },
  prow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  prowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  slotRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  leftTag: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#EAF4EE', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 },
  leftTagText: { fontFamily: FONTS.bodySemi, fontSize: 11, color: COLORS.leaf },
  pname: { fontFamily: FONTS.head, fontSize: 16, lineHeight: 20, color: COLORS.ink },
  swap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.brandSoft,
  },
  smallBtn: { paddingVertical: 7, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: COLORS.brand },
  smallBtnText: { fontFamily: FONTS.bodySemi, fontSize: 12, color: COLORS.brand },
  logged: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 4 },
});
