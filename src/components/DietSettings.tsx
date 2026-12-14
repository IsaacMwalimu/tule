import { StyleSheet, Text, View } from 'react-native';

import { COLORS, DIETS, FONTS } from '@/data/constants';
import type { DietId } from '@/data/types';
import { t } from '@/lib/i18n';
import { Chip, ChipRow } from './Chip';
import { Toggle } from './Toggle';

interface Props {
  diets: DietId[];
  kenyanFirst: boolean;
  onToggleDiet: (d: DietId) => void;
  onToggleKenyan: () => void;
}

/** Diet chips plus the "Show Kenyan dishes first" switch. Used in onboarding and Find. */
export function DietSettings({ diets, kenyanFirst, onToggleDiet, onToggleKenyan }: Props) {
  return (
    <View>
      <ChipRow>
        {DIETS.map((d) => (
          <Chip key={d.id} label={d.label} selected={diets.includes(d.id)} onPress={() => onToggleDiet(d.id)} />
        ))}
      </ChipRow>
      <View style={styles.row}>
        <Text style={styles.label}>{t('Show Kenyan dishes first')}</Text>
        <Toggle value={kenyanFirst} onValueChange={onToggleKenyan} accessibilityLabel={t('Show Kenyan dishes first')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginTop: 18,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.line,
  },
  label: { fontFamily: FONTS.bodyMedium, fontSize: 16, color: COLORS.ink, flex: 1 },
});
