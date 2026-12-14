/**
 * Meal costs that follow the user's own prices.
 *
 * Every built-in meal has a hand-set cost per person (meals.ts). When the user sets their local
 * price for a staple, the meal's cost moves by the difference for the amount of that staple one
 * person eats in the meal:
 *
 *   cost = base + Σ amount_i × (userPrice_i − defaultPrice_i) / unitSize_i
 *
 * So doubling the tomato price only adds the tomato share of the meal, not the whole meal.
 * Recipes the user added keep the cost they entered.
 */
import { INGREDIENT_STAPLE, QUANTITIES, STAPLE_BY_ID } from '@/data/food';
import type { Meal, StapleId } from '@/data/types';

let prices: Partial<Record<StapleId, number>> = {};
let pricesKey = '';
const cache = new Map<string, number>();

/** Called by the store whenever settings change. */
export function setPrices(next: Partial<Record<StapleId, number>> | undefined): void {
  const key = JSON.stringify(next ?? {});
  if (key === pricesKey) return;
  pricesKey = key;
  prices = next ?? {};
  cache.clear();
}

/** KSh per person for this meal at the user's prices, rounded to 5. */
export function costOf(meal: Meal): number {
  if (meal.custom) return meal.cost;
  const hit = cache.get(meal.id);
  if (hit != null) return hit;
  let delta = 0;
  for (const ing of meal.ingredients) {
    const map = INGREDIENT_STAPLE[ing];
    const qty = QUANTITIES[ing];
    if (!map || !qty) continue;
    const user = prices[map.staple];
    if (user == null) continue;
    const staple = STAPLE_BY_ID.get(map.staple)!;
    const amount = qty.amount * (map.factor ?? 1); // in the staple's unit
    delta += (amount * (user - staple.price)) / staple.size;
  }
  const value = Math.max(Math.round(meal.cost * 0.3), Math.round((meal.cost + delta) / 5) * 5);
  cache.set(meal.id, value);
  return value;
}

/** True if the user has set at least one of their own prices. */
export function hasOwnPrices(): boolean {
  return Object.keys(prices).length > 0;
}
