import { Check } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, MEAL_TYPES } from '@/data/constants';
import { getMeal } from '@/data/meals';
import type { Meal, MealType } from '@/data/types';
import { defaultMealType, today } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { useAppStore, useUiStore } from '@/lib/store';
import { Button } from './Button';
import { Segmented } from './Segmented';
import { Text } from './Text';

/** The likely slot: the current meal time if the meal suits it, otherwise its first slot. */
function likelySlot(meal: Meal): MealType {
  const now = defaultMealType();
  return meal.slots.includes(now) ? now : meal.slots[0];
}

interface Props {
  meal: Meal;
  visible: boolean;
  onClose: () => void;
}

/** "I ate this" bottom sheet: choose Breakfast/Lunch/Dinner/Snack, then log it to today. */
export function LogSheet({ meal, visible, onClose }: Props) {
  const [slot, setSlot] = useState<MealType>(() => likelySlot(meal));
  const insets = useSafeAreaInsets();
  const logMeal = useAppStore((s) => s.logMeal);
  const showToast = useUiStore((s) => s.showToast);
  const existing = useAppStore((s) => s.log.find((e) => e.date === today() && e.slot === slot));

  useEffect(() => {
    if (visible) setSlot(likelySlot(meal));
  }, [visible, meal]);

  const label = MEAL_TYPES.find((x) => x.id === slot)!.label.toLowerCase();
  const replaced = existing && existing.mealId !== meal.id ? getMeal(existing.mealId) : undefined;

  const log = () => {
    logMeal(meal.id, slot);
    onClose();
    showToast(t("Logged to today's {slot}", { slot: label }));
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel={t('Close')} />
      <View style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]} accessibilityViewIsModal>
        <View style={styles.grab} />
        <Text variant="section" style={{ fontSize: 20 }} accessibilityRole="header">
          {t('Which meal was it?')}
        </Text>
        <Text variant="hint" style={{ marginTop: 4, marginBottom: 14 }}>
          {t('{meal}, today', { meal: meal.name })}
        </Text>
        <Segmented options={MEAL_TYPES} value={slot} onChange={setSlot} />
        <Text variant="caption" style={styles.note}>
          {replaced ? t("Replaces {meal} for today's {slot}.", { meal: replaced.name.toLowerCase(), slot: label }) : ' '}
        </Text>
        <Button label={t('Log as {slot}', { slot: label })} onPress={log} icon={(c) => <Check size={18} color={c} />} />
        <Button label={t('Cancel')} kind="text" onPress={onClose} style={{ marginTop: 4 }} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(43,29,20,0.45)' },
  sheet: {
    backgroundColor: COLORS.cream,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingTop: 10,
    paddingHorizontal: 20,
  },
  grab: { width: 40, height: 4, borderRadius: 2, backgroundColor: COLORS.line, alignSelf: 'center', marginBottom: 14 },
  note: { marginTop: 10, marginBottom: 16, minHeight: 17 },
});
