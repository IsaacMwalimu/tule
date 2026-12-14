import { StyleSheet, View } from 'react-native';
import Svg, { Ellipse, Path, Rect } from 'react-native-svg';

import { COLORS, FONTS } from '@/data/constants';
import { Text } from './Text';

const UGALI = '#F1EAD6';
const LEAF_LIGHT = '#3E9A5E';
// Saffron is too pale for steam on the cream background, so go a shade deeper.
const STEAM = { stroke: '#E39A22', strokeWidth: 2.4, strokeLinecap: 'round', fill: 'none' } as const;

/**
 * The food mark on its own: a paprika enamel bowl of ugali and sukuma with rising steam.
 * Same drawing as the app icon (which uses a cream bowl on paprika). Few, bold shapes so it
 * still reads at header size.
 */
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" accessible={false}>
      {/* steam */}
      <Path d="M13 11c-2-2 2-3.6 0-6" {...STEAM} />
      <Path d="M20 9.5c-2-2.1 2-3.8 0-6.5" {...STEAM} />
      <Path d="M27 11c-2-2 2-3.6 0-6" {...STEAM} />
      {/* ugali mound */}
      <Path
        d="M8.5 21.5C9.5 15.5 14 13.5 20 13.5S30.5 15.5 31.5 21.5Z"
        fill={UGALI}
        stroke={COLORS.brandDeep}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      {/* sukuma leaves */}
      <Ellipse cx={30} cy={18.6} rx={4.6} ry={2.3} fill={COLORS.leaf} transform="rotate(-28 30 18.6)" />
      <Ellipse cx={26.6} cy={19.8} rx={3.4} ry={1.8} fill={LEAF_LIGHT} transform="rotate(-8 26.6 19.8)" />
      {/* bowl, enamel band and rim */}
      <Path d="M3.5 21.5H36.5C36.5 30 29.5 35 20 35S3.5 30 3.5 21.5Z" fill={COLORS.brand} />
      <Path d="M5.2 26.2H34.8" stroke={COLORS.cream} strokeWidth={1.6} strokeLinecap="round" />
      <Rect x={2} y={19.8} width={36} height={3.6} rx={1.8} fill={COLORS.brandDeep} />
    </Svg>
  );
}

/** Mark plus the "tule" wordmark, for screen headers. */
export function Logo({ size = 30 }: { size?: number }) {
  return (
    <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel="tule">
      <LogoMark size={Math.round(size * 1.45)} />
      {/* A generous line height: Bricolage's tall ascenders get clipped on iOS when it is tight. */}
      <Text style={[styles.word, { fontSize: size, lineHeight: Math.round(size * 1.4), paddingTop: Math.round(size * 0.12) }]}>
        tule
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  word: { fontFamily: FONTS.headBold, letterSpacing: -1.2, color: COLORS.brand, includeFontPadding: false },
});
