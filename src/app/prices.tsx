import { router } from 'expo-router';
import { ArrowLeft, Check, RotateCcw } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, IconButton } from '@/components/Button';
import { StickyFooter } from '@/components/Layout';
import { Text } from '@/components/Text';
import { COLORS, FONTS } from '@/data/constants';
import { STAPLES } from '@/data/food';
import type { StapleId } from '@/data/types';
import { t } from '@/lib/i18n';
import { useAppStore, useUiStore } from '@/lib/store';

/** The user's own staple prices. Meal and plan costs follow them (see lib/cost.ts). */
export default function Prices() {
  const prices = useAppStore((s) => s.settings.prices);
  const setPrice = useAppStore((s) => s.setPrice);
  const resetPrices = useAppStore((s) => s.resetPrices);
  const showToast = useUiStore((s) => s.showToast);
  // Text being typed, so a half-typed number is not saved until the field is left.
  const [draft, setDraft] = useState<Partial<Record<StapleId, string>>>({});

  const commit = (id: StapleId) => {
    const text = draft[id];
    if (text == null) return;
    const n = Number(text.replace(/[^\d.]/g, ''));
    setPrice(id, text.trim() === '' ? null : n);
    setDraft((d) => {
      const next = { ...d };
      delete next[id];
      return next;
    });
  };

  const done = () => {
    (Object.keys(draft) as StapleId[]).forEach(commit);
    showToast(t('Prices saved. Meal costs now use them.'));
    router.back();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topbar}>
        <IconButton onPress={done} accessibilityLabel={t('Back')}>
          <ArrowLeft size={20} color={COLORS.ink} />
        </IconButton>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
          <Text variant="title" accessibilityRole="header">
            {t('My prices')}
          </Text>
          <Text variant="hint" style={{ marginTop: 4 }}>
            {t('Enter what you pay where you shop. Leave a box empty to use the typical price shown.')}
          </Text>
          {Object.keys(prices).length ? (
            <Pressable onPress={resetPrices} accessibilityRole="button" hitSlop={8} style={styles.reset}>
              <RotateCcw size={15} color={COLORS.brand} />
              <Text style={styles.resetText}>{t('Use typical prices for everything')}</Text>
            </Pressable>
          ) : null}

          <View style={{ marginTop: 14 }}>
            {STAPLES.map((s) => {
              const own = prices[s.id];
              const value = draft[s.id] ?? (own != null ? String(own) : '');
              return (
                <View key={s.id} style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text variant="label">{t(s.label)}</Text>
                    <Text variant="caption" style={{ marginTop: 1 }}>
                      {t('per {unit}', { unit: t(s.per) })} · {t('typical KSh {n}', { n: s.price })}
                    </Text>
                  </View>
                  <View style={styles.inputWrap}>
                    <Text style={styles.ksh}>KSh</Text>
                    <TextInput
                      value={value}
                      onChangeText={(x) => setDraft((d) => ({ ...d, [s.id]: x }))}
                      onEndEditing={() => commit(s.id)}
                      onBlur={() => commit(s.id)}
                      placeholder={String(s.price)}
                      placeholderTextColor={COLORS.grey}
                      keyboardType="number-pad"
                      returnKeyType="done"
                      maxLength={6}
                      accessibilityLabel={t('{food} price in shillings per {unit}', { food: t(s.label), unit: t(s.per) })}
                      style={[styles.input, own != null && styles.inputOwn]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
          <Text variant="caption" style={{ marginTop: 14 }}>
            {t('Typical prices are rough Nairobi retail estimates from late 2025. Each meal cost changes only by the share of that food it uses.')}
          </Text>
        </ScrollView>
        <StickyFooter>
          <Button label={t('Save prices')} icon={(c) => <Check size={18} color={c} />} onPress={done} />
        </StickyFooter>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  topbar: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6 },
  pad: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 40 },
  reset: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  resetText: { fontFamily: FONTS.bodySemi, fontSize: 14, color: COLORS.brand },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  inputWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ksh: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.grey },
  input: {
    width: 84,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.white,
    paddingHorizontal: 10,
    fontFamily: FONTS.bodyMedium,
    fontSize: 16,
    color: COLORS.ink,
    textAlign: 'right',
  },
  inputOwn: { borderColor: COLORS.brand },
});
