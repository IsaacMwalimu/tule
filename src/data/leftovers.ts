/**
 * "Cook once, eat twice".
 *
 * BATCH: dishes that keep well in a covered pot or the fridge for a day, so a double pot at dinner
 * can be tomorrow's lunch. Fried, grilled and fresh dishes are left out on purpose.
 *
 * NEXT: a different dish you can make from the leftovers.
 */
export const BATCH = new Set<string>([
  'githeri', 'mukimo-beef', 'pilau', 'rice-beans', 'matoke', 'beef-rice', 'cabbage-rice', 'waru-chapati',
  'kamande-rice', 'egg-curry', 'fish-curry', 'coconut-beans', 'chicken-rice', 'mbaazi', 'kienyeji-chicken',
  'kuku-kupaka', 'wali-nazi-beans', 'goat-stew-chapati', 'pumpkin-rice', 'spinach-dal', 'chana-rice',
  'soya-rice', 'minji-rice', 'bone-soup', 'lentil-soup', 'muthokoi', 'ugali-beans', 'matoke-beef',
  'chapati-chicken-curry', 'rice-ndengu', 'chapati-beans', 'chapati-ndengu', 'veg-curry-chapati', 'viazi-nazi',
  'veg-pilau', 'beans-sweet-potato', 'biringanya-chapati', 'chapati-beef', 'ugali-sukuma-beef', 'biryani',
  'njahi-bananas', 'mseto', 'chicken-pilau', 'ndizi-nazi', 'supu-mbuzi',
]);

export const NEXT: Record<string, { to: string; tip: string }> = {
  githeri: { to: 'githeri-fry', tip: 'Fry leftover githeri with onion and a little curry powder for breakfast.' },
  'rice-beans': { to: 'veg-fried-rice', tip: 'Day-old rice fries best. Turn the rice into vegetable fried rice.' },
  'beef-rice': { to: 'chapati-beef', tip: 'Warm the leftover stew and eat it with chapati.' },
  'chicken-rice': { to: 'chicken-wrap', tip: 'Shred the leftover chicken into a chapati wrap with kachumbari.' },
  pilau: { to: 'veg-fried-rice', tip: 'Leftover pilau keeps a day. Warm it with a splash of water.' },
  'ugali-sukuma': { to: 'sukuma-egg-ugali', tip: 'Slice cold ugali, fry it lightly and serve with an egg.' },
  'ugali-beans': { to: 'chapati-beans', tip: 'Leftover beans are lunch tomorrow with a chapati.' },
};
