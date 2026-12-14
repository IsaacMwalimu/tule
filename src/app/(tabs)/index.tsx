import { router } from 'expo-router';
import {
  BookOpen,
  CalendarRange,
  ChartColumn,
  ChevronRight,
  Flag,
  Leaf,
  MessageCircle,
  Refrigerator,
  Settings as SettingsIcon,
  Shuffle,
  Smile,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/components/Button';
import { List, StickyHeader } from '@/components/Layout';
import { Logo } from '@/components/Logo';
import { Plate } from '@/components/Plate';
import { Text } from '@/components/Text';
import { COLORS, FONTS, MEAL_TYPES } from '@/data/constants';
import { getMeal, MEALS } from '@/data/meals';
import { inSeasonNow, seasonalIn } from '@/data/seasons';
import type { Meal } from '@/data/types';
import { costOf } from '@/lib/cost';
import { defaultMealType, greeting, today } from '@/lib/dates';
import { getDishOfTheDay } from '@/lib/dishOfTheDay';
import { t } from '@/lib/i18n';
import { fitsDiet, groupShort, hasIngredient, ideasFor, listJoin, score } from '@/lib/match';
import { todaysPlan } from '@/lib/planner';
import { shareToday } from '@/lib/shareToday';
import { useAppStore, useUiStore } from '@/lib/store';
import { useWeek } from '@/lib/useWeek';

/** Icon tile colours for the Start rows: a soft background with a strong icon on it. */
const TINTS = {
  paprika: { bg: COLORS.brandSoft, fg: COLORS.brand },
  saffron: { bg: COLORS.saffronSoft, fg: '#A86A06' },
  leaf: { bg: '#E6F2EA', fg: COLORS.leaf },
} as const;
type Tint = keyof typeof TINTS;

/** Soft, warm shadow for raised cards. */
const LIFT = {
  shadowColor: COLORS.brandDeep,
  shadowOpacity: 0.1,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
} as const;

function StartRow({ Icon, title, sub, onPress, tint = 'paprika' }: { Icon: LucideIcon; title: string; sub: string; onPress: () => void; tint?: Tint }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.srow, pressed && { opacity: 0.7 }]}>
      <View style={[styles.ib, { backgroundColor: TINTS[tint].bg }]}>
        <Icon size={20} color={TINTS[tint].fg} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="label">{title}</Text>
        <Text variant="hint" style={{ fontSize: 13, marginTop: 1 }}>
          {sub}
        </Text>
      </View>
      <ChevronRight size={18} color={COLORS.grey} />
    </Pressable>
  );
}

/** A horizontal strip of meal cards. */
function MealStrip({ meals }: { meals: Meal[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={styles.stripInner}>
      {meals.map((meal) => (
        <Pressable
          key={meal.id}
          onPress={() => router.push({ pathname: '/meal/[id]', params: { id: meal.id } })}
          accessibilityRole="button"
          accessibilityLabel={`${meal.name}, ${t('{n} minutes', { n: meal.time })}, ${t('{n} shillings', { n: costOf(meal) })}`}
          style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
        >
          <Plate meal={meal} size={116} />
          <Text style={styles.cardName} numberOfLines={2}>
            {meal.name}
          </Text>
          <Text variant="caption" style={{ marginTop: 2 }}>
            {t('{n} min', { n: meal.time })} · KSh {costOf(meal)}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export default function Home() {
  const settings = useAppStore((s) => s.settings);
  const customCount = useAppStore((s) => s.customMeals.length);
  const have = useUiStore((s) => s.find.have);
  const wk = useWeek();
  const type = defaultMealType();
  const typeLabel = MEAL_TYPES.find((x) => x.id === type)!.label.toLowerCase();
  const dish = getDishOfTheDay();
  const ideas = useMemo(() => ideasFor(type, settings, wk).map((x) => x.meal), [type, settings, wk]);

  const season = inSeasonNow();
  const seasonal = useMemo(() => {
    const f = { type: 'any' as const, moods: [], budget: 'any' as const, time: 'any' as const, have: [] };
    return MEALS.filter((m) => fitsDiet(m, settings.diets) && seasonalIn(m.ingredients).length)
      .map((m) => score(m, f, settings, wk))
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map((x) => x.meal);
  }, [settings, wk]);

  const pantryMeals = useMemo(
    () => (have.length ? MEALS.filter((m) => fitsDiet(m, settings.diets) && m.ingredients.some((i) => hasIngredient(i, have))).length : 0),
    [have, settings],
  );

  const plan = useAppStore((s) => s.plan);
  const planned = todaysPlan(plan, today());
  const plannedNow = planned?.meals[type] ?? Object.values(planned?.meals ?? {})[0];
  const plannedMeal = plannedNow ? getMeal(plannedNow) : undefined;
  const planSub = plannedMeal
    ? t('Today: {meal}', { meal: plannedMeal.name.toLowerCase() })
    : plan
      ? t('See your plan and shopping list')
      : t('A balanced plan with a shopping list');

  const balanceSub = wk.low.length
    ? t("You're low on {groups}", { groups: listJoin(wk.low.map(groupShort)) })
    : wk.missing.length
      ? t('Nearly there on {groups}', { groups: listJoin(wk.missing.map(groupShort)) })
      : t('Your week looks balanced');

  const haveSub = have.length
    ? t('{n} saved · {m} meals use them', { n: have.length, m: pantryMeals })
    : t('Cook with what is already in the kitchen');

  const startFind = (section: string) =>
    router.navigate({ pathname: '/find', params: { section, t: String(Date.now()) } });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.pad} stickyHeaderIndices={[0]}>
        <StickyHeader contentStyle={styles.header}>
          <Logo />
          <IconButton onPress={() => router.push('/settings')} accessibilityLabel={t('Settings')}>
            <SettingsIcon size={20} color={COLORS.ink} />
          </IconButton>
        </StickyHeader>
        <Text variant="lead" style={{ fontSize: 15, marginTop: 8, marginBottom: 4 }}>
          {greeting()}
        </Text>
        <Text variant="display">Tule nini leo?</Text>

        {/* Kenya is eating today */}
        <Pressable
          onPress={() => router.push({ pathname: '/meal/[id]', params: { id: dish.meal.id } })}
          accessibilityRole="button"
          accessibilityLabel={`${t('Kenya is eating today')}: ${dish.meal.name}, ${t('{n}% of plates logged today', { n: dish.pct })}${dish.sample ? `, ${t('sample figure')}` : ''}`}
          style={({ pressed }) => [styles.banner, pressed && { opacity: 0.7 }]}
        >
          <Plate meal={dish.meal} size={76} />
          <View style={{ flex: 1 }}>
            <View style={styles.bannerLbl}>
              <TrendingUp size={13} color={COLORS.brandDeep} />
              <Text style={styles.bannerLblText}>{t('Kenya is eating today')}</Text>
            </View>
            <Text variant="section" style={{ marginVertical: 2 }}>
              {dish.meal.name}
            </Text>
            <Text variant="caption" style={{ fontSize: 13 }}>
              {t('{n}% of plates logged today', { n: dish.pct })}
              {dish.sample ? ` · ${t('sample figure')}` : ''}
            </Text>
          </View>
          <ChevronRight size={18} color={COLORS.grey} />
        </Pressable>

        {/* Can't decide? */}
        <View style={styles.pickCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.pickTitle}>{t("Can't decide?")}</Text>
            <Text style={styles.pickBody}>{t("We'll choose a {slot} that fits your settings.", { slot: typeLabel })}</Text>
            <Pressable
              onPress={() => router.navigate({ pathname: '/pick', params: { go: String(Date.now()) } })}
              accessibilityRole="button"
              style={({ pressed }) => [styles.pickBtn, pressed && { opacity: 0.85 }]}
            >
              <Shuffle size={18} color={COLORS.brandDeep} />
              <Text style={styles.pickBtnText}>{t('Pick for me')}</Text>
            </Pressable>
          </View>
          <View style={styles.deco}>
            <View style={styles.glow} />
            <Plate
              look={[
                ['pieces', '#D49A4A'],
                ['cup', '#C08A5C'],
              ]}
              seed="deco"
              size={96}
            />
          </View>
        </View>

        <Text variant="section" style={{ marginTop: 28, marginBottom: 10 }} accessibilityRole="header">
          {t('Start with')}
        </Text>
        <List>
          <StartRow
            Icon={CalendarRange}
            title={plan ? (plan.kind === 'week' ? t('My week plan') : t('My month plan')) : t('Plan my week or month')}
            sub={planSub}
            onPress={() => router.push('/plan')}
            tint="paprika"
          />
          {plannedMeal ? (
            <StartRow
              Icon={MessageCircle}
              title={t("Send today's meals on WhatsApp")}
              sub={t('To your family, or whoever is cooking')}
              tint="leaf"
              onPress={() => void shareToday()}
            />
          ) : null}
          <StartRow Icon={ChartColumn} title={t('Balance my week')} sub={balanceSub} tint="leaf" onPress={() => router.push({ pathname: '/results', params: { mode: 'balance' } })} />
          <StartRow Icon={Smile} title={t('How I feel')} sub={t('Comforting, spicy, light or a treat')} tint="saffron" onPress={() => startFind('mood')} />
          <StartRow Icon={Wallet} title={t('What I can spend')} sub={t('From under KSh 100')} tint="paprika" onPress={() => startFind('budget')} />
          <StartRow Icon={Refrigerator} title={t('What I have at home')} sub={haveSub} tint="leaf" onPress={() => startFind('have')} />
          <StartRow Icon={Flag} title={t('Kenyan dishes')} sub={t('Ugali, githeri, pilau and more')} tint="paprika" onPress={() => router.push({ pathname: '/results', params: { mode: 'kenyan' } })} />
          <StartRow
            Icon={BookOpen}
            title={t('My recipes')}
            sub={customCount ? t('{n} of your own recipes', { n: customCount }) : t('Add a dish your family loves')}
            onPress={() => router.push(customCount ? '/saved' : '/recipe')}
            tint="saffron"
          />
        </List>

        {season.length && seasonal.length ? (
          <>
            <View style={styles.seasonHead}>
              <Leaf size={18} color={COLORS.leaf} />
              <Text variant="section" accessibilityRole="header">
                {t('In season now')}
              </Text>
            </View>
            <Text variant="hint" style={{ marginBottom: 12 }}>
              {t('Usually plentiful this month: {items}. Prices vary by area.', {
                items: listJoin(season.map((s) => t(s.label).toLowerCase())),
              })}
            </Text>
            <MealStrip meals={seasonal} />
          </>
        ) : null}

        <Text variant="section" style={{ marginTop: 28, marginBottom: 12 }} accessibilityRole="header">
          {t('Ideas for {slot}', { slot: typeLabel })}
        </Text>
        <MealStrip meals={ideas} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  pad: { paddingHorizontal: 20, paddingBottom: 28 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, paddingBottom: 6 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 22,
    padding: 14,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    ...LIFT,
  },
  bannerLbl: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: COLORS.saffronSoft,
  },
  bannerLblText: { fontFamily: FONTS.bodySemi, fontSize: 12, color: COLORS.brandDeep },
  pickCard: {
    marginTop: 20,
    backgroundColor: COLORS.brand,
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    overflow: 'hidden',
    ...LIFT,
  },
  pickTitle: { fontFamily: FONTS.headBold, fontSize: 22, letterSpacing: -0.5, color: COLORS.white },
  pickBody: { fontFamily: FONTS.body, fontSize: 14, lineHeight: 20, color: COLORS.white, opacity: 0.85, marginTop: 4, marginBottom: 14 },
  pickBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  pickBtnText: { fontFamily: FONTS.bodySemi, fontSize: 16, color: COLORS.brandDeep },
  deco: { alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: COLORS.saffron, opacity: 0.35 },
  srow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  ib: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  seasonHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 28, marginBottom: 4 },
  strip: { marginHorizontal: -20 },
  stripInner: { paddingHorizontal: 20, gap: 12, paddingTop: 4, paddingBottom: 18 },
  card: { width: 140, padding: 12, borderRadius: 20, backgroundColor: COLORS.white, ...LIFT },
  cardName: { fontFamily: FONTS.bodySemi, fontSize: 14, lineHeight: 18, color: COLORS.ink, marginTop: 8, minHeight: 36 },
});
