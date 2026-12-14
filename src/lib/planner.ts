/**
 * Weekly and monthly meal plans.
 *
 * The planner fills each slot greedily, in order, and scores every candidate meal on:
 *  - food groups that are behind pace for the current 7-day block (fruit and vegetables count a little more)
 *  - the daily budget (spend so far today plus a reserve for the slots still to fill)
 *  - variety (nothing from the previous 2 days, at most 2 of the same meal in a 7-day block)
 *  - the "Kenyan dishes first" setting
 *  - a little randomness, so two plans with the same settings differ
 * A month plan is planned as consecutive 7-day blocks (the last block is 2 days).
 *
 * The weekly food group targets are the same as the Week tab (Kenya's 2017 dietary guidelines).
 *
 * Costs: meal costs are per person (at the user's own prices, see cost.ts). A weekly budget is for
 * the whole household, so it is turned into a per-person daily limit: weekBudget / 7 / household.
 *
 * Leftovers ("cook once, eat twice"): when on, a batch-friendly dinner is also the next day's lunch.
 */
import { DAILY_BUDGETS, FOOD_GROUPS, MEAL_TYPES, PLAN_KINDS } from '@/data/constants';
import { QUANTITIES, type Qty } from '@/data/food';
import { BATCH } from '@/data/leftovers';
import { getMeal, MEALS, TREATS } from '@/data/meals';
import type { GroupId, Meal, MealType, Plan, PlanDay, PlanOptions, Settings } from '@/data/types';
import { costOf } from './cost';
import { addDays, weekday } from './dates';
import { fitsDiet, groupStatus, type GroupStatus } from './match';

const SLOT_ORDER: MealType[] = MEAL_TYPES.map((t) => t.id);
const ZERO = (): Record<GroupId, number> => ({ starch: 0, protein: 0, veg: 0, fruit: 0, dairy: 0 });

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const blockOf = (dayIndex: number) => Math.floor(dayIndex / 7);
export const blockCount = (plan: Pick<Plan, 'days'>) => Math.ceil(plan.days.length / 7);
export const blockDays = (plan: Pick<Plan, 'days'>, block: number) => plan.days.slice(block * 7, block * 7 + 7);

/** The slot that gets the weekly treat: dinner if planned, else the last planned slot. */
function treatSlot(slots: MealType[]): MealType {
  return slots.includes('dinner') ? 'dinner' : slots[slots.length - 1];
}

function dayCost(meals: PlanDay['meals']): number {
  return Object.values(meals).reduce((sum, id) => {
    const m = id ? getMeal(id) : undefined;
    return sum + (m ? costOf(m) : 0);
  }, 0);
}

/** Cost of the cheapest everyday meal that fits this slot and diet. */
function cheapest(slot: MealType, settings: Settings): number {
  let min = Infinity;
  for (const m of MEALS) if (m.slots.includes(slot) && fitsDiet(m, settings.diets) && costOf(m) < min) min = costOf(m);
  return min === Infinity ? 0 : min;
}

/** The cheapest a 7-day plan can be for the whole household with these meals and diets, KSh. */
export function cheapestWeek(slots: MealType[], settings: Settings): number {
  const perDay = slots.reduce((sum, s) => sum + cheapest(s, settings), 0);
  return Math.ceil((perDay * 7 * Math.max(1, settings.household)) / 50) * 50;
}

/** Per-person spending limit for one day, or undefined for no limit. */
export function dailyMax(opts: PlanOptions, settings: Settings): number | undefined {
  if (opts.weekBudget && opts.weekBudget > 0) return opts.weekBudget / 7 / Math.max(1, settings.household);
  return DAILY_BUDGETS.find((b) => b.id === opts.budget)?.max;
}

/** Last night's dinner, if it can be reused for lunch today. */
function leftoverFrom(days: PlanDay[], index: number, opts: PlanOptions): string | undefined {
  if (!opts.leftovers || index === 0) return undefined;
  const dinner = days[index - 1]?.meals.dinner;
  return dinner && BATCH.has(dinner) ? dinner : undefined;
}

interface Ctx {
  days: PlanDay[];
  index: number;
  date: string;
  slot: MealType;
  today: PlanDay['meals'];
  opts: PlanOptions;
  settings: Settings;
  R: () => number;
  exclude?: string;
}

function chooseMeal(c: Ctx): string | undefined {
  const { days, index, slot, today, opts, settings, R } = c;
  const blockStart = blockOf(index) * 7;
  const dayInBlock = index - blockStart;

  // Group counts and meal use so far in this 7-day block (including meals already picked today).
  const counts = ZERO();
  const used: Record<string, number> = {};
  const add = (id?: string) => {
    const m = id ? getMeal(id) : undefined;
    if (!m) return;
    m.groups.forEach((g) => counts[g]++);
    used[m.id] = (used[m.id] ?? 0) + 1;
  };
  for (let i = blockStart; i < index; i++) Object.values(days[i].meals).forEach(add);
  Object.values(today).forEach(add);

  // Previous two days, for variety.
  const recent = new Set<string>();
  for (let i = Math.max(0, index - 2); i < index; i++) Object.values(days[i].meals).forEach((id) => id && recent.add(id));
  const todayIds = new Set(Object.values(today));

  // Budget: what is left today after reserving the cheapest suitable meal for each slot still to fill.
  const max = dailyMax(opts, settings);
  const later = opts.slots.slice(opts.slots.indexOf(slot) + 1).filter((s) => !today[s]);
  const reserve = later.reduce((sum, s) => sum + cheapest(s, settings), 0);
  const allowance = max == null ? Infinity : max - dayCost(today) - reserve;

  const wantTreat = opts.treat && weekday(c.date) === 6 && slot === treatSlot(opts.slots);
  const base = (pool: Meal[]) => pool.filter((m) => m.slots.includes(slot) && fitsDiet(m, settings.diets) && m.id !== c.exclude);

  let pool = wantTreat ? base(TREATS).filter((m) => costOf(m) <= allowance) : [];
  if (!pool.length) pool = base(MEALS);
  if (!pool.length) return undefined;

  // Relax the rules step by step until something fits.
  const tiers: ((m: Meal) => boolean)[] = [
    (m) => !todayIds.has(m.id) && !recent.has(m.id) && (used[m.id] ?? 0) < 2 && costOf(m) <= allowance,
    (m) => !todayIds.has(m.id) && (used[m.id] ?? 0) < 2 && costOf(m) <= allowance,
    (m) => !todayIds.has(m.id) && costOf(m) <= allowance,
    (m) => !todayIds.has(m.id),
    () => true,
  ];
  let options: Meal[] = [];
  for (const t of tiers) {
    options = pool.filter(t);
    if (options.length) break;
  }
  if (max != null && options.every((m) => costOf(m) > allowance)) {
    // Over budget whatever we pick: take the cheapest few.
    options = [...options].sort((a, b) => costOf(a) - costOf(b)).slice(0, 3);
  }

  const pace = (dayInBlock + 1) / 7;
  let best: Meal | undefined;
  let bestScore = -Infinity;
  for (const m of options) {
    let s = 0;
    for (const g of m.groups) {
      if (g === 'dairy' && settings.diets.includes('vegan')) continue;
      const target = FOOD_GROUPS.find((x) => x.id === g)!.target;
      const behind = Math.max(0, target * pace - counts[g]);
      s += Math.min(behind, 3) * (g === 'fruit' || g === 'veg' ? 1.3 : 1);
    }
    const starchTarget = FOOD_GROUPS.find((x) => x.id === 'starch')!.target;
    if (counts.starch > starchTarget * pace && m.groups.length === 1 && m.groups[0] === 'starch') s -= 2;
    if (settings.kenyanFirst && m.kenyan) s += 1.2;
    // With "cook once, eat twice" on, prefer dinners that can become tomorrow's lunch.
    if (opts.leftovers && slot === 'dinner' && opts.slots.includes('lunch') && BATCH.has(m.id)) s += 2;
    s -= 1.5 * (used[m.id] ?? 0);
    s += R() * 1.5;
    if (s > bestScore) {
      bestScore = s;
      best = m;
    }
  }
  return best?.id;
}

/** Build a new week or month plan. */
export function generatePlan(opts: PlanOptions, settings: Settings, seed = Date.now()): Plan {
  const R = rng(seed);
  const slots = SLOT_ORDER.filter((s) => opts.slots.includes(s));
  const o = { ...opts, slots };
  const n = PLAN_KINDS.find((k) => k.id === opts.kind)!.days;
  const days: PlanDay[] = [];
  for (let i = 0; i < n; i++) {
    const date = addDays(opts.start, i);
    const meals: PlanDay['meals'] = {};
    const leftover: PlanDay['leftover'] = {};
    for (const slot of slots) {
      const reuse = slot === 'lunch' && slots.includes('dinner') ? leftoverFrom(days, i, o) : undefined;
      if (reuse) {
        meals.lunch = reuse;
        leftover.lunch = true;
        continue;
      }
      const id = chooseMeal({ days, index: i, date, slot, today: meals, opts: o, settings, R });
      if (id) meals[slot] = id;
    }
    days.push(Object.keys(leftover).length ? { date, meals, leftover } : { date, meals });
  }
  return { ...o, days, checked: [], createdAt: Date.now() };
}

/** Replace one planned meal with a different one that fits the same rules. */
export function swapPlanMeal(plan: Plan, dayIndex: number, slot: MealType, settings: Settings, seed = Date.now()): Plan {
  const day = plan.days[dayIndex];
  if (!day) return plan;
  const current = day.meals[slot];
  const others = { ...day.meals };
  delete others[slot];
  // Only the slots before this one count as "already picked today" for budget purposes.
  const before: PlanDay['meals'] = {};
  for (const s of plan.slots) if (s !== slot && others[s]) before[s] = others[s];
  const id = chooseMeal({
    days: plan.days,
    index: dayIndex,
    date: day.date,
    slot,
    today: before,
    opts: plan,
    settings,
    R: rng(seed),
    exclude: current,
  });
  if (!id) return plan;
  const days = plan.days.map((d, i) => {
    if (i !== dayIndex) return d;
    const leftover = { ...d.leftover };
    delete leftover[slot]; // a swapped meal is freshly cooked
    return { ...d, meals: { ...d.meals, [slot]: id }, leftover };
  });
  // A new dinner changes tomorrow's leftover lunch.
  const next = days[dayIndex + 1];
  if (slot === 'dinner' && next?.leftover?.lunch) {
    if (BATCH.has(id)) days[dayIndex + 1] = { ...next, meals: { ...next.meals, lunch: id } };
    else {
      const leftover = { ...next.leftover };
      delete leftover.lunch;
      days[dayIndex + 1] = { ...next, leftover };
      return swapPlanMeal({ ...plan, days }, dayIndex + 1, 'lunch', settings, seed + 1);
    }
  }
  return { ...plan, days };
}

export interface BlockSummary {
  meals: number;
  /** For the whole household, KSh. */
  cost: number;
  perDay: number;
  /** Per person for the block, KSh. */
  perPerson: number;
  household: number;
  /** Weekly budget for this block (scaled for a short last block), if one was set. */
  budget?: number;
  status: Record<GroupId, GroupStatus>;
  /** Groups that are Low or Almost there in this block. */
  light: GroupId[];
}

/** Totals and food group balance for one 7-day block of a plan. */
export function blockSummary(plan: Plan, block: number, settings: Settings): BlockSummary {
  const days = blockDays(plan, block);
  const counts = ZERO();
  let meals = 0;
  let perPerson = 0;
  for (const d of days) {
    for (const id of Object.values(d.meals)) {
      const m = id ? getMeal(id) : undefined;
      if (!m) continue;
      meals++;
      perPerson += costOf(m);
      m.groups.forEach((g) => counts[g]++);
    }
  }
  const household = Math.max(1, settings.household);
  const cost = perPerson * household;
  const scale = days.length / 7;
  const status = {} as Record<GroupId, GroupStatus>;
  FOOD_GROUPS.forEach((g) => (status[g.id] = groupStatus(counts[g.id], g.target * scale, settings.diets, g.id)));
  const light = FOOD_GROUPS.filter((g) => ['low', 'almost'].includes(status[g.id].id)).map((g) => g.id);
  const budget = plan.weekBudget ? Math.round((plan.weekBudget * days.length) / 7) : undefined;
  return { meals, cost, perDay: days.length ? Math.round(cost / days.length) : 0, perPerson, household, budget, status, light };
}

export interface ShoppingItem {
  name: string;
  /** How many planned meals use it. */
  count: number;
  meals: string[];
  /** Total amount for the household, when Tule knows a typical portion. */
  qty?: Qty;
}

/** Ingredients for one 7-day block, most used first. Amounts are for `household` people. */
export function shoppingList(plan: Plan, block: number, household = 1): ShoppingItem[] {
  const map = new Map<string, ShoppingItem>();
  for (const d of blockDays(plan, block)) {
    for (const id of Object.values(d.meals)) {
      const m = id ? getMeal(id) : undefined;
      if (!m) continue;
      for (const ing of m.ingredients) {
        const key = ing.toLowerCase();
        const item = map.get(key) ?? { name: ing, count: 0, meals: [] };
        item.count++;
        if (!item.meals.includes(m.name)) item.meals.push(m.name);
        const per = QUANTITIES[ing];
        if (per) item.qty = { unit: per.unit, amount: (item.qty?.amount ?? 0) + per.amount * Math.max(1, household) };
        map.set(key, item);
      }
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Index of the block containing a date, or 0 if outside the plan. */
export function blockForDate(plan: Plan, date: string): number {
  const i = plan.days.findIndex((d) => d.date === date);
  return i < 0 ? 0 : blockOf(i);
}

/** Today's planned meals, if today is in the plan. */
export function todaysPlan(plan: Plan | null, date: string): PlanDay | undefined {
  return plan?.days.find((d) => d.date === date);
}
