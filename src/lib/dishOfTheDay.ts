import { DISH_OF_THE_DAY } from '@/data/constants';
import { getMeal } from '@/data/meals';
import type { Meal } from '@/data/types';

export interface DishOfTheDay {
  meal: Meal;
  /** Share of today's logged plates, 0 to 100. */
  pct: number;
  /** True while the figure is a placeholder rather than real user data. */
  sample: boolean;
}

/**
 * Picks today's dish from the sample table by day of week.
 *
 * To switch to real data, make this return the most logged meal today across all users
 * (and its share of all logs) with sample: false. The Home banner only reads this function.
 */
export function getDishOfTheDay(date = new Date()): DishOfTheDay {
  const d = DISH_OF_THE_DAY[date.getDay()];
  return { meal: getMeal(d.id)!, pct: d.pct, sample: true };
}
