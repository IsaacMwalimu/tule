import { Platform, Switch, type SwitchProps } from 'react-native';

import { COLORS } from '@/data/constants';

// react-native-web colours the "on" thumb with activeThumbColor, which the native typings don't include.
const webThumb = Platform.OS === 'web' ? ({ activeThumbColor: COLORS.white } as object) : {};

/** On/off switch in Tule colours, on phones and on the web. */
export function Toggle({ value, onValueChange, accessibilityLabel }: Pick<SwitchProps, 'value' | 'onValueChange' | 'accessibilityLabel'>) {
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: COLORS.line, true: COLORS.brand }}
      thumbColor={COLORS.white}
      ios_backgroundColor={COLORS.line}
      accessibilityLabel={accessibilityLabel}
      {...webThumb}
    />
  );
}
