import { Minus, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { COLORS, FONTS } from '@/data/constants';
import { t } from '@/lib/i18n';
import { Text } from './Text';

interface Props {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  /** Spoken name, e.g. "People you cook for". */
  label: string;
}

/** − 3 + control for small whole numbers. */
export function Stepper({ value, onChange, min = 1, max = 12, label }: Props) {
  const btn = (dir: -1 | 1) => {
    const next = value + dir;
    const disabled = next < min || next > max;
    const Icon = dir < 0 ? Minus : Plus;
    return (
      <Pressable
        onPress={() => !disabled && onChange(next)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={dir < 0 ? t('Fewer') : t('More')}
        accessibilityState={{ disabled }}
        hitSlop={6}
        style={({ pressed }) => [styles.btn, disabled && { opacity: 0.35 }, pressed && { opacity: 0.6 }]}
      >
        <Icon size={18} color={COLORS.brand} />
      </Pressable>
    );
  };
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'increment' && value < max) onChange(value + 1);
        if (e.nativeEvent.actionName === 'decrement' && value > min) onChange(value - 1);
      }}
    >
      {btn(-1)}
      <Text style={styles.value}>{value}</Text>
      {btn(1)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  btn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { fontFamily: FONTS.head, fontSize: 22, color: COLORS.ink, minWidth: 28, textAlign: 'center' },
});
