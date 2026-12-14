import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, FONTS } from '@/data/constants';

interface Props<T extends string> {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}

export function Segmented<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <View style={styles.wrap} accessibilityRole="radiogroup">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable
            key={o.id}
            onPress={() => onChange(o.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={[styles.item, on && styles.on]}
          >
            <Text style={[styles.label, on && styles.labelOn]} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', backgroundColor: COLORS.brandSoft, borderRadius: 12, padding: 3, gap: 2 },
  item: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  on: {
    backgroundColor: COLORS.white,
    shadowColor: COLORS.ink,
    shadowOpacity: 0.12,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  label: { fontFamily: FONTS.bodyMedium, fontSize: 13, color: COLORS.brandDeep },
  labelOn: { fontFamily: FONTS.bodySemi, color: COLORS.ink },
});
