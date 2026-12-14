import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { COLORS, FONTS } from '@/data/constants';

type Kind = 'primary' | 'secondary' | 'muted' | 'text';

interface Props {
  label: string;
  onPress?: () => void;
  kind?: Kind;
  icon?: (color: string) => ReactNode;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}

const fg: Record<Kind, string> = {
  primary: COLORS.white,
  secondary: COLORS.brand,
  muted: COLORS.brandDeep,
  text: COLORS.brand,
};

export function Button({ label, onPress, kind = 'primary', icon, style, disabled }: Props) {
  const color = fg[kind];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.base,
        styles[kind],
        pressed && kind === 'primary' && { backgroundColor: COLORS.brandDeep },
        pressed && kind !== 'primary' && { opacity: 0.7 },
        style,
      ]}
    >
      <View style={styles.inner}>
        {icon ? icon(color) : null}
        <Text style={[styles.label, { color }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

/** Small round icon button, e.g. back and save. */
export function IconButton({
  onPress,
  children,
  accessibilityLabel,
  selected,
}: {
  onPress: () => void;
  children: ReactNode;
  accessibilityLabel: string;
  selected?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={selected === undefined ? undefined : { selected }}
      hitSlop={6}
      style={({ pressed }) => [styles.icon, pressed && { opacity: 0.7 }]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  inner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  primary: { backgroundColor: COLORS.brand },
  secondary: { backgroundColor: COLORS.white, borderWidth: 1.5, borderColor: COLORS.brand },
  muted: { backgroundColor: COLORS.brandSoft },
  text: { backgroundColor: 'transparent', height: 46 },
  label: { fontFamily: FONTS.bodySemi, fontSize: 16 },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
});
