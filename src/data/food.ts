/**
 * Amounts and prices.
 *
 * QUANTITIES: a typical amount of each ingredient for ONE person in ONE meal. Used to turn the
 * shopping list into real amounts ("Tomatoes: about 1.5 kg") for the household size.
 * These are kitchen estimates, not nutrition advice; a nutritionist or cook can adjust them here.
 *
 * STAPLES: foods whose local price the user can set. Defaults are rough Nairobi retail prices
 * from late 2025 (KNBS and press reports). Prices differ by town and month, which is why users
 * can change them. Meal costs are adjusted from the user's prices in src/lib/cost.ts.
 */
import type { StapleId } from './types';

export type Unit = 'g' | 'ml' | 'pc' | 'bunch' | 'tsp' | 'tbsp' | 'clove' | 'slice' | 'tin';

export interface Qty {
  amount: number;
  unit: Unit;
}

const q = (amount: number, unit: Unit): Qty => ({ amount, unit });

/** Keys are ingredient names exactly as written in meals.ts. */
export const QUANTITIES: Record<string, Qty> = {
  Onions: q(40, 'g'),
  Tomatoes: q(80, 'g'),
  Garlic: q(1, 'clove'),
  Rice: q(90, 'g'),
  'Maize flour': q(130, 'g'),
  Lemon: q(0.25, 'pc'),
  'Wheat flour': q(80, 'g'),
  Carrots: q(40, 'g'),
  Sugar: q(10, 'g'),
  Potatoes: q(200, 'g'),
  Eggs: q(2, 'pc'),
  Milk: q(150, 'ml'),
  Dhania: q(0.1, 'bunch'),
  Chilli: q(0.5, 'pc'),
  Bananas: q(1, 'pc'),
  'Coconut milk': q(100, 'ml'),
  Cabbage: q(150, 'g'),
  Chicken: q(200, 'g'),
  'Sukuma wiki': q(0.3, 'bunch'),
  'Curry powder': q(0.5, 'tsp'),
  Beans: q(80, 'g'),
  Avocado: q(0.5, 'pc'),
  'Tea leaves': q(1, 'tsp'),
  Beef: q(150, 'g'),
  Mangoes: q(1, 'pc'),
  Bread: q(2, 'slice'),
  Yoghurt: q(150, 'ml'),
  'Green peas': q(60, 'g'),
  Ginger: q(5, 'g'),
  Yeast: q(2, 'g'),
  'Sweet potatoes': q(250, 'g'),
  'Green pepper': q(0.25, 'pc'),
  Chapati: q(2, 'pc'),
  Cardamom: q(0.25, 'tsp'),
  Turmeric: q(0.25, 'tsp'),
  Pawpaw: q(200, 'g'),
  Maize: q(60, 'g'),
  Fish: q(200, 'g'),
  'Beef mince': q(120, 'g'),
  'Soy sauce': q(1, 'tbsp'),
  Pineapple: q(150, 'g'),
  'Peanut butter': q(1, 'tbsp'),
  Cassava: q(250, 'g'),
  Tilapia: q(1, 'pc'),
  Tamarind: q(1, 'tbsp'),
  Spaghetti: q(100, 'g'),
  'Red lentils': q(70, 'g'),
  'Pumpkin leaves': q(0.3, 'bunch'),
  'Pilau masala': q(1, 'tsp'),
  'Pigeon peas': q(80, 'g'),
  Oranges: q(2, 'pc'),
  Oats: q(50, 'g'),
  Ndengu: q(80, 'g'),
  Matoke: q(300, 'g'),
  'Maize cob': q(1, 'pc'),
  Honey: q(1, 'tbsp'),
  Groundnuts: q(50, 'g'),
  'Gram flour': q(40, 'g'),
  'Goat meat': q(200, 'g'),
  Cucumber: q(0.25, 'pc'),
  Butter: q(10, 'g'),
  'Baking powder': q(0.5, 'tsp'),
  Arrowroots: q(250, 'g'),
  Watermelon: q(300, 'g'),
  Tuna: q(0.5, 'tin'),
  Terere: q(0.3, 'bunch'),
  Spinach: q(0.3, 'bunch'),
  'Soya chunks': q(50, 'g'),
  'Sorghum flour': q(50, 'g'),
  Smokies: q(1, 'pc'),
  Saga: q(0.3, 'bunch'),
  'Rice flour': q(60, 'g'),
  Pumpkin: q(250, 'g'),
  Prawns: q(150, 'g'),
  Pork: q(200, 'g'),
  'Popcorn maize': q(40, 'g'),
  'Passion fruit': q(3, 'pc'),
  Omena: q(80, 'g'),
  Okra: q(100, 'g'),
  Octopus: q(200, 'g'),
  Noodles: q(90, 'g'),
  Mrenda: q(0.3, 'bunch'),
  'Millet flour': q(50, 'g'),
  Matumbo: q(200, 'g'),
  Managu: q(0.3, 'bunch'),
  Mala: q(300, 'ml'),
  Liver: q(150, 'g'),
  Lentils: q(70, 'g'),
  Kunde: q(0.3, 'bunch'),
  'Ice cream': q(100, 'ml'),
  'Groundnut flour': q(20, 'g'),
  Granola: q(40, 'g'),
  Flatbread: q(1, 'pc'),
  'Chilli sauce': q(1, 'tbsp'),
  Chickpeas: q(80, 'g'),
  Cheese: q(30, 'g'),
  'Burger buns': q(1, 'pc'),
  'Biryani masala': q(1, 'tsp'),
  'Beef bones': q(250, 'g'),
  Aubergine: q(150, 'g'),
  Aliya: q(100, 'g'),
  Mitoo: q(0.3, 'bunch'),
  Nderema: q(0.3, 'bunch'),
  Njahi: q(80, 'g'),
  Coffee: q(1, 'tbsp'),
  'Grated coconut': q(40, 'g'),
  'Sesame seeds': q(1, 'tsp'),
  Crab: q(400, 'g'),
  Lobster: q(1, 'pc'),
};

export interface Staple {
  id: StapleId;
  label: string;
  /** What the price is for, shown next to the input. */
  per: string;
  /** Default KSh for one `per` unit. */
  price: number;
  /** How many grams / ml / pieces / bunches one `per` unit holds. */
  size: number;
  unit: 'g' | 'ml' | 'pc' | 'bunch';
}

export const STAPLES: Staple[] = [
  { id: 'unga', label: 'Maize flour (unga)', per: '2 kg packet', price: 175, size: 2000, unit: 'g' },
  { id: 'wheat', label: 'Wheat flour', per: '2 kg packet', price: 190, size: 2000, unit: 'g' },
  { id: 'rice', label: 'Rice', per: 'kg', price: 200, size: 1000, unit: 'g' },
  { id: 'beans', label: 'Beans', per: 'kg', price: 180, size: 1000, unit: 'g' },
  { id: 'ndengu', label: 'Ndengu (green grams)', per: 'kg', price: 220, size: 1000, unit: 'g' },
  { id: 'sukuma', label: 'Sukuma wiki', per: 'bunch', price: 25, size: 1, unit: 'bunch' },
  { id: 'cabbage', label: 'Cabbage', per: 'kg', price: 60, size: 1000, unit: 'g' },
  { id: 'tomatoes', label: 'Tomatoes', per: 'kg', price: 120, size: 1000, unit: 'g' },
  { id: 'onions', label: 'Onions', per: 'kg', price: 130, size: 1000, unit: 'g' },
  { id: 'potatoes', label: 'Potatoes', per: 'kg', price: 90, size: 1000, unit: 'g' },
  { id: 'beef', label: 'Beef', per: 'kg', price: 700, size: 1000, unit: 'g' },
  { id: 'chicken', label: 'Chicken', per: 'kg', price: 550, size: 1000, unit: 'g' },
  { id: 'fish', label: 'Fish', per: 'kg', price: 450, size: 1000, unit: 'g' },
  { id: 'eggs', label: 'Eggs', per: 'egg', price: 17, size: 1, unit: 'pc' },
  { id: 'milk', label: 'Milk', per: 'litre', price: 130, size: 1000, unit: 'ml' },
  { id: 'sugar', label: 'Sugar', per: 'kg', price: 180, size: 1000, unit: 'g' },
  { id: 'bananas', label: 'Bananas', per: 'banana', price: 10, size: 1, unit: 'pc' },
  { id: 'avocado', label: 'Avocado', per: 'avocado', price: 25, size: 1, unit: 'pc' },
];

export const STAPLE_BY_ID = new Map(STAPLES.map((s) => [s.id, s]));

/**
 * Which staple price applies to an ingredient. `factor` converts the ingredient's own unit to the
 * staple's unit (a tilapia is about 400 g of fish).
 */
export const INGREDIENT_STAPLE: Record<string, { staple: StapleId; factor?: number }> = {
  'Maize flour': { staple: 'unga' },
  'Wheat flour': { staple: 'wheat' },
  Rice: { staple: 'rice' },
  Beans: { staple: 'beans' },
  Ndengu: { staple: 'ndengu' },
  'Sukuma wiki': { staple: 'sukuma' },
  Cabbage: { staple: 'cabbage' },
  Tomatoes: { staple: 'tomatoes' },
  Onions: { staple: 'onions' },
  Potatoes: { staple: 'potatoes' },
  Beef: { staple: 'beef' },
  'Beef mince': { staple: 'beef' },
  Chicken: { staple: 'chicken' },
  Fish: { staple: 'fish' },
  Tilapia: { staple: 'fish', factor: 400 },
  Eggs: { staple: 'eggs' },
  Milk: { staple: 'milk' },
  Sugar: { staple: 'sugar' },
  Bananas: { staple: 'bananas' },
  Avocado: { staple: 'avocado' },
};
