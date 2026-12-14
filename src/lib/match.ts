/**
 * Filtering, scoring and ranking. Ported from fits(), score(), rank() and week() in tule-prototype.html.
 */
import { BUDGETS, FOOD_GROUPS, MOODS, TIMES } from '@/data/constants';
import { ALL_MEALS, getMeal, MEALS } from '@/data/meals';
import { seasonalIn } from '@/data/seasons';
import type { DietId, FindFilters, GroupId, LogEntry, Meal, MealType, ResultsMode, Settings } from '@/data/types';
import { costOf } from './cost';
import { addDays, today } from './dates';
import { t } from './i18n';

/* ---------------- Diet and filters ---------------- */

export function fitsDiet(m: Meal, diets: DietId[]): boolean {
  return diets.every((d) => {
    switch (d) {
      case 'vegetarian':
        return m.diet.vegetarian;
      case 'vegan':
        return m.diet.vegan;
      case 'glutenfree':
        return m.diet.glutenFree;
      case 'halal':
        return m.diet.halal || m.diet.vegetarian; // vegetarian meals also count as halal
    }
  });
}

export function fits(m: Meal, f: FindFilters, diets: DietId[]): boolean {
  const b = BUDGETS.find((x) => x.id === f.budget)!;
  const cost = costOf(m);
  if (b.min != null && cost < b.min) return false;
  if (b.max != null && cost >= b.max) return false;
  const t = TIMES.find((x) => x.id === f.time)!;
  if (t.max != null && m.time > t.max) return false;
  if (f.type !== 'any' && !m.slots.includes(f.type)) return false;
  if (f.moods.length && !f.moods.some((x) => m.moods.includes(x))) return false;
  return fitsDiet(m, diets);
}

/* ---------------- Ingredients at home ---------------- */

const ALIAS: Record<string, string> = {
  'ugali flour': 'maize flour',
  unga: 'maize flour',
  kale: 'sukuma wiki',
  'green grams': 'ndengu',
  chapo: 'chapati',
  tomato: 'tomatoes',
  potato: 'potatoes',
};

/** Lowercase, apply aliases, drop a plural ending. */
export function normIngredient(s: string): string {
  let x = s.toLowerCase().trim();
  x = ALIAS[x] ?? x;
  return x.replace(/(es|s)$/, '');
}

/** Case-insensitive, plural-tolerant, prefix match: "Sukuma" matches "Sukuma wiki". */
export function hasIngredient(ingredient: string, have: string[]): boolean {
  const a = normIngredient(ingredient);
  return have.some((h) => {
    const b = normIngredient(h);
    return !!b && (a === b || (a.startsWith(b) && b.length >= 4) || b.startsWith(a));
  });
}

/* ---------------- Week balance ---------------- */

export type GroupStatusId = 'low' | 'almost' | 'good' | 'alot' | 'na';
export interface GroupStatus {
  id: GroupStatusId;
  label: string;
}

/** Status of one food group against its weekly target. Dairy is not expected of vegans. */
export function groupStatus(n: number, target: number, diets: DietId[] = [], group?: GroupId): GroupStatus {
  if (group === 'dairy' && diets.includes('vegan')) return { id: 'na', label: t('Not needed (vegan)') };
  const r = n / target;
  if (r < 0.5) return { id: 'low', label: t('Low') };
  if (r < 0.85) return { id: 'almost', label: t('Almost there') };
  if (r <= 1.3) return { id: 'good', label: t('Good') };
  return { id: 'alot', label: t('A lot') };
}

export interface WeekInfo {
  counts: Record<GroupId, number>;
  status: Record<GroupId, GroupStatus>;
  /** Groups that are Low or Almost there. */
  missing: GroupId[];
  /** Groups that are Low. */
  low: GroupId[];
  starchHigh: boolean;
  top: { meal: Meal; n: number } | null;
  entries: number;
  /** Meals eaten today or yesterday. */
  recent: Set<string>;
}

export function weekInfo(log: LogEntry[], diets: DietId[] = []): WeekInfo {
  const t = today();
  const from = addDays(t, -6);
  const yesterday = addDays(t, -1);
  const counts = { starch: 0, protein: 0, veg: 0, fruit: 0, dairy: 0 } as Record<GroupId, number>;
  const freq: Record<string, number> = {};
  const recent = new Set<string>();
  let entries = 0;
  for (const e of log) {
    if (e.date === t || e.date === yesterday) recent.add(e.mealId);
    if (e.date < from || e.date > t) continue;
    const m = getMeal(e.mealId);
    if (!m) continue;
    entries++;
    m.groups.forEach((g) => counts[g]++);
    freq[m.id] = (freq[m.id] ?? 0) + 1;
  }
  const status = {} as Record<GroupId, GroupStatus>;
  FOOD_GROUPS.forEach((g) => (status[g.id] = groupStatus(counts[g.id], g.target, diets, g.id)));
  const missing = FOOD_GROUPS.filter((g) => ['low', 'almost'].includes(status[g.id].id)).map((g) => g.id);
  const low = FOOD_GROUPS.filter((g) => status[g.id].id === 'low').map((g) => g.id);
  const topEntry = Object.entries(freq).sort((a, b) => b[1] - a[1])[0];
  const topMeal = topEntry ? getMeal(topEntry[0]) : undefined;
  return {
    counts,
    status,
    missing,
    low,
    starchHigh: status.starch.id === 'alot',
    top: topMeal ? { meal: topMeal, n: topEntry[1] } : null,
    entries,
    recent,
  };
}

/* ---------------- Copy helpers ---------------- */

export const groupShort = (id: GroupId) => FOOD_GROUPS.find((g) => g.id === id)!.short;

export function listJoin(a: string[]): string {
  return a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} ${t('and')} ${a[a.length - 1]}`;
}

const capFirst = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/* ---------------- Scoring ---------------- */

export interface Scored {
  meal: Meal;
  score: number;
  reason: string;
}

/**
 * +3 per matching mood, up to +8 for the share of ingredients at home, +2.5 for Kenyan if the
 * switch is on, +1.5 per food group missing this week, +1 if it uses something in season,
 * -3 if eaten today or yesterday, -2 for starch-only meals when starch is already high.
 */
export function score(m: Meal, f: FindFilters, settings: Settings, wk: WeekInfo): Scored {
  let s = 0;
  const why: string[] = [];

  const mm = f.moods.filter((x) => m.moods.includes(x));
  s += 3 * mm.length;
  if (mm.length) {
    why.push(listJoin(mm.map((x) => (x === 'treat' ? t('a treat') : MOODS.find((y) => y.id === x)!.label.toLowerCase()))));
  }

  if (f.have.length) {
    const n = m.ingredients.filter((i) => hasIngredient(i, f.have)).length;
    s += (8 * n) / m.ingredients.length;
    if (n) why.push(t('you have {n} of {total} ingredients', { n, total: m.ingredients.length }));
  }

  if (settings.kenyanFirst && m.kenyan) s += 2.5;

  const fill = m.groups.filter((g) => wk.missing.includes(g));
  s += 1.5 * fill.length;
  if (fill.length) why.push(t("adds {groups} you've been missing", { groups: listJoin(fill.map(groupShort)) }));

  const seasonal = seasonalIn(m.ingredients);
  if (seasonal.length) {
    s += 1;
    why.push(t('{items} in season', { items: listJoin(seasonal.map((i) => t(i).toLowerCase())) }));
  }

  if (wk.recent.has(m.id)) s -= 3;
  if (wk.starchHigh && m.groups.length === 1 && m.groups[0] === 'starch') s -= 2;

  let reason = capFirst(why.join(', '));
  if (!reason) reason = m.kenyan ? t('A Kenyan favourite that fits your settings') : t('Fits your settings');
  return { meal: m, score: s, reason };
}

const byScore = (a: Scored, b: Scored) => b.score - a.score || a.meal.time - b.meal.time;

/** Ranked results for the Results screen. */
export function rank(mode: ResultsMode, f: FindFilters, settings: Settings, wk: WeekInfo): Scored[] {
  let list: Meal[];
  let sf = f;
  if (mode === 'find') {
    const pool = f.moods.includes('treat') ? ALL_MEALS : MEALS;
    list = pool.filter((m) => fits(m, f, settings.diets));
  } else {
    sf = { type: 'any', moods: [], budget: 'any', time: 'any', have: f.have };
    list =
      mode === 'kenyan'
        ? MEALS.filter((m) => m.kenyan && fitsDiet(m, settings.diets))
        : MEALS.filter(
            (m) => fitsDiet(m, settings.diets) && m.groups.some((g) => wk.missing.includes(g)) && !wk.recent.has(m.id),
          );
  }
  return list.map((m) => score(m, sf, settings, wk)).sort(byScore);
}

/** Count only, for the live "Show 12 meals" button. */
export function countMatches(f: FindFilters, settings: Settings): number {
  const pool = f.moods.includes('treat') ? ALL_MEALS : MEALS;
  return pool.filter((m) => fits(m, f, settings.diets)).length;
}

/** Top ideas for a meal type, for the Home strip. */
export function ideasFor(type: MealType, settings: Settings, wk: WeekInfo, n = 8): Scored[] {
  const f: FindFilters = { type, moods: [], budget: 'any', time: 'any', have: [] };
  return MEALS.filter((m) => fitsDiet(m, settings.diets) && m.slots.includes(type))
    .map((m) => score(m, f, settings, wk))
    .sort(byScore)
    .slice(0, n);
}

/** Meals that fill this week's gaps, skipping anything eaten today or yesterday. */
export function balanceSuggestions(settings: Settings, wk: WeekInfo, n = 4): { meal: Meal; reason: string }[] {
  const f: FindFilters = { type: 'any', moods: [], budget: 'any', time: 'any', have: [] };
  return MEALS.filter((m) => fitsDiet(m, settings.diets) && !wk.recent.has(m.id) && m.groups.some((g) => wk.missing.includes(g)))
    .map((m) => {
      const fill = m.groups.filter((g) => wk.missing.includes(g));
      return { meal: m, fill, s: fill.length * 10 + score(m, f, settings, wk).score };
    })
    .sort((a, b) => b.s - a.s)
    .slice(0, n)
    .map((x) => ({ meal: x.meal, reason: t('Adds {groups}', { groups: listJoin(x.fill.map(groupShort)) }) }));
}

/** Meals Pick for me can choose from. Treats are left out. */
export function pickPool(type: MealType, settings: Settings): Meal[] {
  return MEALS.filter((m) => fitsDiet(m, settings.diets) && m.slots.includes(type));
}

/** Short summary line for the Results header, e.g. "Lunch · Spicy · Under 250". */
export function filterSummary(f: FindFilters, settings: Settings, labels: {
  type: (id: FindFilters['type']) => string;
  mood: (id: FindFilters['moods'][number]) => string;
  budget: (id: FindFilters['budget']) => string;
  time: (id: FindFilters['time']) => string;
  diet: (id: DietId) => string;
}): string {
  const p: string[] = [];
  if (f.type !== 'any') p.push(labels.type(f.type));
  f.moods.forEach((x) => p.push(labels.mood(x)));
  if (f.budget !== 'any') p.push(labels.budget(f.budget));
  if (f.time !== 'any') p.push(labels.time(f.time));
  if (f.have.length) p.push(f.have.length === 1 ? t('Using 1 thing you have') : t('Using {n} things you have', { n: f.have.length }));
  settings.diets.forEach((d) => p.push(labels.diet(d)));
  return p.join(' · ') || t('Everything');
}
