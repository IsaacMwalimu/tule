import { StyleSheet, Text as RNText, type TextProps } from 'react-native';

import { COLORS, FONTS } from '@/data/constants';

type Variant = 'display' | 'title' | 'section' | 'name' | 'body' | 'lead' | 'hint' | 'caption' | 'label';

interface Props extends TextProps {
  variant?: Variant;
  color?: string;
  weight?: 'regular' | 'medium' | 'semi';
}

export function Text({ variant = 'body', color, weight, style, ...rest }: Props) {
  const w = weight === 'medium' ? FONTS.bodyMedium : weight === 'semi' ? FONTS.bodySemi : undefined;
  return (
    <RNText
      {...rest}
      style={[styles[variant], w ? { fontFamily: w } : null, color ? { color } : null, style]}
    />
  );
}

const styles = StyleSheet.create({
  display: { fontFamily: FONTS.headBold, fontSize: 34, lineHeight: 37, letterSpacing: -1, color: COLORS.ink },
  title: { fontFamily: FONTS.headBold, fontSize: 28, lineHeight: 32, letterSpacing: -0.5, color: COLORS.ink },
  section: { fontFamily: FONTS.head, fontSize: 18, lineHeight: 24, letterSpacing: -0.2, color: COLORS.ink },
  name: { fontFamily: FONTS.head, fontSize: 17, lineHeight: 21, letterSpacing: -0.2, color: COLORS.ink },
  body: { fontFamily: FONTS.body, fontSize: 16, lineHeight: 23, color: COLORS.ink },
  lead: { fontFamily: FONTS.body, fontSize: 16, lineHeight: 23, color: COLORS.grey },
  hint: { fontFamily: FONTS.body, fontSize: 14, lineHeight: 20, color: COLORS.grey },
  caption: { fontFamily: FONTS.body, fontSize: 12, lineHeight: 17, color: COLORS.grey },
  label: { fontFamily: FONTS.bodySemi, fontSize: 16, lineHeight: 22, color: COLORS.ink },
});
