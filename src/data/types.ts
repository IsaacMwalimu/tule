export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type MealTypeOrAny = MealType | 'any';
export type MoodId = 'comforting' | 'light' | 'spicy' | 'hearty' | 'quick' | 'fresh' | 'treat';
export type DietId = 'vegetarian' | 'vegan' | 'glutenfree' | 'halal';
export type GroupId = 'starch' | 'protein' | 'veg' | 'fruit' | 'dairy';
export type BudgetId = 'u100' | 'u250' | 'u500' | 'o500' | 'any';
export type TimeId = 't15' | 't30' | 't60' | 'any';

/** Shapes the plate generator knows how to draw. */
export type FoodShape =
  | 'mound' | 'rice' | 'greens' | 'stew' | 'beans' | 'githeri' | 'flat' | 'egg' | 'fruit'
  | 'cup' | 'bowl' | 'pieces' | 'chunks' | 'salad' | 'sticks' | 'fish' | 'cob' | 'nuts'
  | 'omena' | 'noodles' | 'meat' | 'sausage';

/** One item on the plate: [shape, colour]. */
export type PlateItem = [FoodShape, string];

export interface Meal {
  id: string;
  name: string;
  desc: string;
  cuisine: string;
  kenyan: boolean;
  /** Treats only appear when the user picks "Treat yourself". */
  treat: boolean;
  /** Minutes, including prep. */
  time: number;
  /** Approximate KSh per person. */
  cost: number;
  moods: MoodId[];
  diet: { vegetarian: boolean; vegan: boolean; glutenFree: boolean; halal: boolean };
  groups: GroupId[];
  slots: MealType[];
  ingredients: string[];
  steps: string[];
  look: PlateItem[];
  /** A recipe the user added on this phone. */
  custom?: boolean;
  /** Photo for a custom recipe, stored on this phone. */
  photoUri?: string;
}

export interface LogEntry {
  /** Local date, YYYY-MM-DD. */
  date: string;
  slot: MealType;
  mealId: string;
  /** True for the seeded sample week, so "Clear sample" can remove it. */
  sample: boolean;
}

export type Lang = 'en' | 'sw';

/** Staple foods whose local price the user can set. */
export type StapleId =
  | 'unga' | 'wheat' | 'rice' | 'beans' | 'ndengu' | 'sukuma' | 'cabbage' | 'tomatoes' | 'onions'
  | 'potatoes' | 'beef' | 'chicken' | 'fish' | 'eggs' | 'milk' | 'sugar' | 'bananas' | 'avocado';

export interface Reminder {
  on: boolean;
  hour: number;
  minute: number;
}

export interface Settings {
  diets: DietId[];
  kenyanFirst: boolean;
  /** How many people the user cooks for (1-12). Scales shopping amounts and plan costs. */
  household: number;
  lang: Lang;
  reminder: Reminder;
  /** The user's own staple prices (KSh per unit in STAPLES). Missing = use the default. */
  prices: Partial<Record<StapleId, number>>;
  /** When the user last changed a price, YYYY-MM-DD. */
  pricesUpdated?: string;
}

export interface FindFilters {
  type: MealTypeOrAny;
  moods: MoodId[];
  budget: BudgetId;
  time: TimeId;
  have: string[];
}

export type ResultsMode = 'find' | 'balance' | 'kenyan';

/* ---------------- Meal plans ---------------- */

export type PlanKind = 'week' | 'month';
export type DailyBudgetId = 'd300' | 'd600' | 'd1000' | 'any';

export interface PlanDay {
  /** Local date, YYYY-MM-DD. */
  date: string;
  meals: Partial<Record<MealType, string>>;
  /** Slots that reuse last night's dinner ("cook once, eat twice"). */
  leftover?: Partial<Record<MealType, true>>;
}

export interface PlanOptions {
  kind: PlanKind;
  /** First day of the plan, YYYY-MM-DD. */
  start: string;
  slots: MealType[];
  budget: DailyBudgetId;
  /** One treat a week, on Saturday. */
  treat: boolean;
  /** Household budget for each 7 days, KSh. Overrides `budget` when set. */
  weekBudget?: number | null;
  /** Reuse a batch dinner for the next day's lunch. */
  leftovers?: boolean;
}

export interface Plan extends PlanOptions {
  days: PlanDay[];
  /** Ticked shopping list items, keyed "<week index>:<ingredient>". */
  checked: string[];
  createdAt: number;
}
