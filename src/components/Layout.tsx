import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS } from '@/data/constants';
import { Text } from './Text';

/** Section heading with an optional hint line underneath. */
export function Section({
  title,
  hint,
  children,
  style,
  onLayout,
}: {
  title: string;
  hint?: string;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  onLayout?: (y: number) => void;
}) {
  return (
    <View style={[styles.section, style]} onLayout={onLayout ? (e) => onLayout(e.nativeEvent.layout.y) : undefined}>
      <Text variant="section" accessibilityRole="header">
        {title}
      </Text>
      {hint ? (
        <Text variant="hint" style={styles.hint}>
          {hint}
        </Text>
      ) : (
        <View style={{ height: 12 }} />
      )}
      {children}
    </View>
  );
}

/** Sticky bottom bar for the main action on a screen. */
/**
 * Screen title bar that stays pinned while the page scrolls. Put it as the FIRST child of a
 * ScrollView that has `stickyHeaderIndices={[0]}` and `contentContainerStyle` padded 20 at the sides.
 *
 * Layout goes in `contentStyle`, not `style`: on native, ScrollView's sticky wrapper takes the
 * child's `style` for itself and replaces it, so a `flexDirection: 'row'` passed as `style` is lost.
 */
export function StickyHeader({ children, contentStyle }: { children: ReactNode; contentStyle?: StyleProp<ViewStyle> }) {
  return <View style={[styles.stickyHeader, contentStyle]}>{children}</View>;
}

export function StickyFooter({ children, tabBelow }: { children: ReactNode; tabBelow?: boolean }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.footer, { paddingBottom: tabBelow ? 12 : 12 + insets.bottom }]}>{children}</View>;
}

/** List container with a hairline on top. */
export function List({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.list, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  stickyHeader: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
    backgroundColor: COLORS.cream,
    zIndex: 2,
  },
  section: { marginTop: 28 },
  hint: { marginTop: 4, marginBottom: 12 },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 20,
    backgroundColor: COLORS.cream,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.line,
  },
  list: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.line },
});
