import { router } from 'expo-router';
import { ChevronRight, Clock, Flag } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, FONTS } from '@/data/constants';
import type { Meal } from '@/data/types';
import { costOf } from '@/lib/cost';
import { t } from '@/lib/i18n';
import { Plate } from './Plate';

/** "25 min · KSh 120 · Kenyan" */
export function MealMeta({ meal, center }: { meal: Meal; center?: boolean }) {
  return (
    <View style={[styles.meta, center && { justifyContent: 'center' }]}>
      <Clock size={14} color={COLORS.grey} />
      <Text style={styles.metaText}>{t('{n} min', { n: meal.time })}</Text>
      <Text style={styles.dot}>·</Text>
      <Text style={styles.metaText}>KSh {costOf(meal)}</Text>
      {meal.kenyan ? (
        <>
          <Text style={styles.dot}>·</Text>
          <Flag size={13} color={COLORS.brand} />
          <Text style={[styles.metaText, styles.ke]}>{t('Kenyan')}</Text>
        </>
      ) : null}
      {meal.custom ? (
        <>
          <Text style={styles.dot}>·</Text>
          <Text style={[styles.metaText, styles.ke]}>{t('My recipe')}</Text>
        </>
      ) : null}
    </View>
  );
}

interface Props {
  meal: Meal;
  reason?: string;
  best?: boolean;
}

/** A list row with a plate thumbnail. Opens the meal page. */
export const MealRow = memo(function MealRow({ meal, reason, best }: Props) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/meal/[id]', params: { id: meal.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${meal.name}, ${t('{n} minutes', { n: meal.time })}, ${t('{n} shillings', { n: costOf(meal) })}${best ? `, ${t('Best match')}` : ''}`}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
    >
      <Plate meal={meal} size={64} />
      <View style={styles.body}>
        {best ? (
          <View style={styles.best}>
            <Text style={styles.bestText}>{t('Best match')}</Text>
          </View>
        ) : null}
        <Text style={styles.name}>{meal.name}</Text>
        <MealMeta meal={meal} />
        {reason ? <Text style={styles.reason}>{reason}</Text> : null}
      </View>
      <ChevronRight size={18} color={COLORS.grey} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  body: { flex: 1, gap: 3 },
  name: { fontFamily: FONTS.head, fontSize: 17, lineHeight: 21, color: COLORS.ink },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  metaText: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.grey },
  ke: { color: COLORS.brand, fontFamily: FONTS.bodyMedium },
  dot: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.grey, marginHorizontal: 2 },
  reason: { fontFamily: FONTS.bodyMedium, fontSize: 13, lineHeight: 18, color: COLORS.leaf },
  best: { alignSelf: 'flex-start', backgroundColor: COLORS.brand, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, marginBottom: 2 },
  bestText: { fontFamily: FONTS.bodySemi, fontSize: 11, color: COLORS.white },
});
