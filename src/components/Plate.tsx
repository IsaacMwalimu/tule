import { Image } from 'expo-image';
import { memo } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { COLORS } from '@/data/constants';
import { MEAL_PHOTOS } from '@/data/photos';
import type { Meal, PlateItem } from '@/data/types';
import { cachedPlateSvg } from '@/lib/plate';

interface Props {
  size: number;
  /** Draw this meal. */
  meal?: Meal;
  /** Or draw a custom plate (empty states, decoration). */
  look?: PlateItem[];
  seed?: string;
  /** Use the drawing even when a photo exists. */
  drawn?: boolean;
}

/**
 * A meal shown as a round photo with a paprika enamel rim, or, when there is no photo,
 * drawn on a white enamel plate with a paprika rim and a small chip.
 */
export const Plate = memo(function Plate({ size, meal, look, seed, drawn }: Props) {
  const photo = meal && !drawn ? (meal.photoUri ? { src: { uri: meal.photoUri } } : MEAL_PHOTOS[meal.id]) : undefined;
  // Decorative: the meal name is always shown next to it, so hide it from screen readers.
  if (photo) {
    const rim = Math.max(2, Math.round(size * 0.035));
    return (
      <View
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        style={{ width: size, height: size, borderRadius: size / 2, borderWidth: rim, borderColor: COLORS.brand, backgroundColor: COLORS.white, overflow: 'hidden' }}
      >
        <Image source={photo.src} style={{ flex: 1 }} contentFit="cover" transition={150} recyclingKey={meal!.id} />
      </View>
    );
  }
  const xml = meal ? cachedPlateSvg(meal.look, meal.id) : cachedPlateSvg(look ?? [], seed ?? 'empty');
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
      <SvgXml xml={xml} width={size} height={size} />
    </View>
  );
});
