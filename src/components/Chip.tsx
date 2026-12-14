import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, FONTS } from '@/data/constants';

interface Props {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: (color: string) => ReactNode;
  accessibilityLabel?: string;
}

export function Chip({ label, selected = false, onPress, icon, accessibilityLabel }: Props) {
  const color = selected ? COLORS.white : COLORS.ink;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      hitSlop={4}
      style={({ pressed }) => [styles.chip, selected && styles.on, pressed && styles.pressed]}
    >
      {icon ? icon(color) : null}
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

/** A static tag, e.g. a food group on the meal page. */
export function Tag({ label }: { label: string }) {
  return (
    <View style={styles.tag}>
      <Text style={styles.tagText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.white,
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  on: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
  pressed: { opacity: 0.75 },
  label: { fontFamily: FONTS.bodyMedium, fontSize: 14 },
  tag: { backgroundColor: COLORS.brandSoft, borderRadius: 8, paddingVertical: 5, paddingHorizontal: 10 },
  tagText: { fontFamily: FONTS.bodyMedium, fontSize: 13, color: COLORS.brandDeep },
});
