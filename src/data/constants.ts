import { t } from '@/lib/i18n';
import type { BudgetId, DailyBudgetId, DietId, GroupId, Lang, MealType, MealTypeOrAny, MoodId, PlanKind, TimeId } from './types';

/**
 * Warm kitchen palette. Brand is paprika; text on it and brand text on cream both pass WCAG AA.
 * Keep app.json (splash, adaptive icon, notification colour) in step when changing brand or cream.
 */
export const COLORS = {
  cream: '#FFF8EF', // screen background
  ink: '#2B1D14', // espresso, main text
  brand: '#C2410C', // paprika
  brandDeep: '#9C3410',
  brandSoft: '#FCE8D8',
  saffron: '#F4B23E', // warm accent, decoration only (too light for text)
  saffronSoft: '#FDF0D5',
  chilli: '#C81D3A', // only for "Buy" and the saved heart
  leaf: '#2E7D4B', // "You have this", good status
  grey: '#76665A',
  line: '#EFE3D3',
  white: '#FFFFFF',
} as const;

export const FONTS = {
  head: 'BricolageGrotesque_600SemiBold',
  headBold: 'BricolageGrotesque_800ExtraBold',
  body: 'Onest_400Regular',
  bodyMedium: 'Onest_500Medium',
  bodySemi: 'Onest_600SemiBold',
} as const;

export const MOODS: { id: MoodId; label: string }[] = [
  { id: 'comforting', get label() { return t('Comforting'); } },
  { id: 'light', get label() { return t('Light'); } },
  { id: 'spicy', get label() { return t('Spicy'); } },
  { id: 'hearty', get label() { return t('Hearty'); } },
  { id: 'quick', get label() { return t('Quick'); } },
  { id: 'fresh', get label() { return t('Fresh'); } },
  { id: 'treat', get label() { return t('Treat yourself'); } },
];

export const DIETS: { id: DietId; label: string }[] = [
  { id: 'vegetarian', get label() { return t('Vegetarian'); } },
  { id: 'vegan', get label() { return t('Vegan'); } },
  { id: 'glutenfree', get label() { return t('Gluten-free'); } },
  { id: 'halal', get label() { return t('Halal'); } },
];

export const BUDGETS: { id: BudgetId; label: string; min?: number; max?: number }[] = [
  { id: 'u100', get label() { return t('Under 100'); }, max: 100 },
  { id: 'u250', get label() { return t('Under 250'); }, max: 250 },
  { id: 'u500', get label() { return t('Under 500'); }, max: 500 },
  { id: 'o500', get label() { return t('500 and above'); }, min: 500 },
  { id: 'any', get label() { return t('Any'); } },
];

export const TIMES: { id: TimeId; label: string; max?: number }[] = [
  { id: 't15', get label() { return t('Under 15 min'); }, max: 15 },
  { id: 't30', get label() { return t('Under 30 min'); }, max: 30 },
  { id: 't60', get label() { return t('Under 1 hour'); }, max: 60 },
  { id: 'any', get label() { return t('Any'); } },
];

export const MEAL_TYPES: { id: MealType; label: string }[] = [
  { id: 'breakfast', get label() { return t('Breakfast'); } },
  { id: 'lunch', get label() { return t('Lunch'); } },
  { id: 'dinner', get label() { return t('Dinner'); } },
  { id: 'snack', get label() { return t('Snack'); } },
];

export const MEAL_TYPES_ANY: { id: MealTypeOrAny; label: string }[] = [
  ...MEAL_TYPES,
  { id: 'any', get label() { return t('Any'); } },
];

/**
 * The five food groups and how many meals a week should include each.
 *
 * Targets follow the frequencies in Kenya's National Guidelines for Healthy Diets and Physical
 * Activity (Ministry of Health, 2017):
 *  - starchy foods as part of meals: 2 meals a day (14 a week)
 *  - green leafy, red and yellow vegetables daily, "plenty": 2 meals a day (14)
 *  - fruit daily: 7
 *  - milk, mala or yoghurt every day: 7
 *  - beans, peas, lentils, nuts at least 4 times a week, plus meat, fish, eggs at least twice a week:
 *    6 at minimum; Tule asks for 7 (one protein meal a day)
 * Counts are "meals that included this group", not portions. A qualified nutritionist should still
 * sign these off before launch. Tule does no calorie or weight tracking.
 */
export const FOOD_GROUPS: { id: GroupId; label: string; short: string; target: number; eg: string }[] = [
  { id: 'starch', get label() { return t('Starches'); }, get short() { return t('starches'); }, target: 14, get eg() { return t('Ugali, rice, chapati, potatoes'); } },
  { id: 'protein', get label() { return t('Proteins'); }, get short() { return t('protein'); }, target: 7, get eg() { return t('Beans, ndengu, eggs, meat, fish'); } },
  { id: 'veg', get label() { return t('Vegetables'); }, get short() { return t('vegetables'); }, target: 14, get eg() { return t('Sukuma, managu, cabbage'); } },
  { id: 'fruit', get label() { return t('Fruit'); }, get short() { return t('fruit'); }, target: 7, get eg() { return t('Bananas, mangoes, avocado'); } },
  { id: 'dairy', get label() { return t('Milk and dairy'); }, get short() { return t('dairy'); }, target: 7, get eg() { return t('Milk, mala, yoghurt'); } },
];

export const QUICK_HAVE = [
  'Maize flour', 'Rice', 'Eggs', 'Beans', 'Sukuma wiki', 'Tomatoes', 'Onions', 'Potatoes',
  'Milk', 'Bananas', 'Chicken', 'Beef', 'Avocado', 'Cabbage', 'Ndengu', 'Wheat flour',
];

/**
 * "Kenya is eating today", indexed by day of week (0 = Sunday).
 *
 * SAMPLE FIGURES. To use real data, replace getDishOfTheDay() in src/lib/dishOfTheDay.ts
 * with an aggregate of what users log today. Nothing else reads this table.
 */
export const DISH_OF_THE_DAY: { id: string; pct: number }[] = [
  { id: 'pilau', pct: 31 },
  { id: 'ugali-sukuma', pct: 38 },
  { id: 'githeri', pct: 24 },
  { id: 'chapati-ndengu', pct: 27 },
  { id: 'rice-beans', pct: 29 },
  { id: 'ugali-tilapia', pct: 22 },
  { id: 'nyama-choma', pct: 26 },
];

/* ---------------- Meal plans ---------------- */

export const PLAN_KINDS: { id: PlanKind; label: string; days: number; hint: string }[] = [
  { id: 'week', get label() { return t('Week'); }, days: 7, get hint() { return t('7 days'); } },
  { id: 'month', get label() { return t('Month'); }, days: 30, get hint() { return t('30 days'); } },
];

/** Per person, per day, in KSh. */
export const DAILY_BUDGETS: { id: DailyBudgetId; label: string; max?: number }[] = [
  { id: 'd300', get label() { return t('Under 300 a day'); }, max: 300 },
  { id: 'd600', get label() { return t('Under 600 a day'); }, max: 600 },
  { id: 'd1000', get label() { return t('Under 1,000 a day'); }, max: 1000 },
  { id: 'any', get label() { return t('Any'); } },
];

/** Language names are shown in their own language, so they are not translated. */
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'sw', label: 'Kiswahili' },
];
