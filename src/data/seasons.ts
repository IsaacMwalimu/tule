/**
 * What is usually in season, and so often cheaper, in Kenya. Months are 1-12.
 *
 * Sources: mango roughly mid-October to January (FreshPlaza, Kenyan exporters); avocado main season
 * roughly March to October (Horticultural Crops Directorate / AFA export calendar). The others are
 * approximate and vary by region and rains: green maize after the long rains (Jul-Sep) and the short
 * rains (Dec-Feb); leafy greens are most plentiful in the rainy seasons (Apr-Jun, Oct-Dec).
 * Shown in the app as "usually in season", never as a promise about prices.
 */
export interface SeasonItem {
  id: string;
  label: string;
  /** Ingredient names from meals.ts that count as this item. */
  ingredients: string[];
  months: number[];
  /** True when the months come from a source rather than general knowledge. */
  sourced: boolean;
}

export const SEASONS: SeasonItem[] = [
  { id: 'mango', label: 'Mangoes', ingredients: ['Mangoes'], months: [10, 11, 12, 1], sourced: true },
  { id: 'avocado', label: 'Avocados', ingredients: ['Avocado'], months: [3, 4, 5, 6, 7, 8, 9, 10], sourced: true },
  { id: 'maize', label: 'Green maize', ingredients: ['Maize cob'], months: [7, 8, 9, 12, 1, 2], sourced: false },
  {
    id: 'greens',
    label: 'Leafy greens',
    ingredients: ['Sukuma wiki', 'Managu', 'Terere', 'Saga', 'Kunde', 'Mrenda', 'Pumpkin leaves', 'Spinach', 'Mitoo', 'Nderema'],
    months: [4, 5, 6, 10, 11, 12],
    sourced: false,
  },
];

/** Items usually in season this month. */
export function inSeasonNow(date = new Date()): SeasonItem[] {
  const m = date.getMonth() + 1;
  return SEASONS.filter((s) => s.months.includes(m));
}

const seasonalIngredients = (date = new Date()) => new Set(inSeasonNow(date).flatMap((s) => s.ingredients));

/** The in-season ingredients this meal uses. */
export function seasonalIn(ingredients: string[], date = new Date()): string[] {
  const set = seasonalIngredients(date);
  return ingredients.filter((i) => set.has(i));
}
