import { router, useLocalSearchParams } from 'expo-router';
import { Plus, RotateCcw, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Chip, ChipRow } from '@/components/Chip';
import { DietSettings } from '@/components/DietSettings';
import { Section, StickyFooter, StickyHeader } from '@/components/Layout';
import { Segmented } from '@/components/Segmented';
import { Text } from '@/components/Text';
import { BUDGETS, COLORS, FONTS, MEAL_TYPES_ANY, MOODS, QUICK_HAVE, TIMES } from '@/data/constants';
import type { MealType } from '@/data/types';
import { t } from '@/lib/i18n';
import { countMatches, normIngredient } from '@/lib/match';
import { useAppStore, useUiStore } from '@/lib/store';

type SectionKey = 'type' | 'mood' | 'budget' | 'time' | 'have' | 'settings';
const MEAL_TYPE_IDS = ['breakfast', 'lunch', 'dinner', 'snack'];

export default function Find() {
  const params = useLocalSearchParams<{ section?: SectionKey; type?: string; t?: string }>();
  const f = useUiStore((s) => s.find);
  const { setFind, toggleMood, addHave, removeHave, resetFind, clearHave, showToast } = useUiStore.getState();
  const settings = useAppStore((s) => s.settings);
  const { toggleDiet, toggleKenyanFirst } = useAppStore.getState();
  const [text, setText] = useState('');

  const scrollRef = useRef<ScrollViewInstance>(null);
  const sectionY = useRef<Partial<Record<SectionKey, number>>>({});
  const at = (k: SectionKey) => (y: number) => {
    sectionY.current[k] = y;
  };

  // Deep links from Home ("How I feel" etc.) and the Week grid "+" buttons.
  useEffect(() => {
    if (!params.t) return;
    if (params.type && MEAL_TYPE_IDS.includes(params.type)) resetFind(params.type as MealType);
    const key = params.section;
    if (key) {
      const go = () => scrollRef.current?.scrollTo({ y: Math.max(0, (sectionY.current[key] ?? 0) - 68), animated: true });
      // Wait a frame so section positions are measured on first open.
      requestAnimationFrame(() => setTimeout(go, 50));
    }
  }, [params.t]); // eslint-disable-line react-hooks/exhaustive-deps

  const n = countMatches(f, settings);
  const quick = QUICK_HAVE.filter((q) => !f.have.some((h) => normIngredient(h) === normIngredient(q)));

  const submitText = () => {
    if (text.trim()) {
      addHave(text);
      setText('');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled" stickyHeaderIndices={[0]}>
          <StickyHeader contentStyle={styles.hdr}>
            <Text variant="title" accessibilityRole="header">
              {t('Find a meal')}
            </Text>
            <Pressable
              onPress={() => {
                resetFind();
                setText('');
                showToast(t('Filters cleared. Your settings and pantry are kept.'));
              }}
              accessibilityRole="button"
              hitSlop={8}
              style={styles.link}
            >
              <RotateCcw size={16} color={COLORS.brand} />
              <Text style={styles.linkText}>{t('Reset')}</Text>
            </Pressable>
          </StickyHeader>

          <Section title={t('Which meal?')} style={{ marginTop: 12 }} onLayout={at('type')}>
            <Segmented options={MEAL_TYPES_ANY} value={f.type} onChange={(type) => setFind({ type })} />
          </Section>

          <Section title={t('How do you feel?')} hint={t('Pick any that fit.')} onLayout={at('mood')}>
            <ChipRow>
              {MOODS.map((m) => (
                <Chip key={m.id} label={m.label} selected={f.moods.includes(m.id)} onPress={() => toggleMood(m.id)} />
              ))}
            </ChipRow>
          </Section>

          <Section title={t('What can you spend?')} hint={t('Per person, in shillings.')} onLayout={at('budget')}>
            <ChipRow>
              {BUDGETS.map((b) => (
                <Chip key={b.id} label={b.label} selected={f.budget === b.id} onPress={() => setFind({ budget: b.id })} />
              ))}
            </ChipRow>
          </Section>

          <Section title={t('Time to cook')} hint={t('Including prep.')} onLayout={at('time')}>
            <ChipRow>
              {TIMES.map((x) => (
                <Chip key={x.id} label={x.label} selected={f.time === x.id} onPress={() => setFind({ time: x.id })} />
              ))}
            </ChipRow>
          </Section>

          <Section title={t('What do you have at home?')} hint={t('Remembered on this phone. Meals that use them come first.')} onLayout={at('have')}>
            <View style={styles.inputRow}>
              <TextInput
                value={text}
                onChangeText={setText}
                onSubmitEditing={submitText}
                placeholder={t('Type an ingredient, e.g. eggs')}
                placeholderTextColor={COLORS.grey}
                returnKeyType="done"
                submitBehavior="submit"
                autoCorrect={false}
                accessibilityLabel={t('Ingredient you have')}
                style={styles.input}
              />
              <Button label={t('Add')} kind="muted" onPress={submitText} style={styles.addBtn} />
            </View>
            {f.have.length ? (
              <View style={{ marginBottom: 14 }}>
                <ChipRow>
                  {f.have.map((h) => (
                    <Chip
                      key={h}
                      label={t(h)}
                      selected
                      accessibilityLabel={t('Remove {item}', { item: t(h) })}
                      onPress={() => removeHave(h)}
                      icon={(c) => <X size={14} color={c} />}
                    />
                  ))}
                </ChipRow>
                <Pressable onPress={clearHave} accessibilityRole="button" hitSlop={8} style={{ marginTop: 10, alignSelf: 'flex-start' }}>
                  <Text style={styles.linkText}>{t('Clear all')}</Text>
                </Pressable>
              </View>
            ) : null}
            <Text variant="caption" style={{ fontSize: 13, marginBottom: 8 }}>
              {t('Quick add')}
            </Text>
            <ChipRow>
              {quick.map((q) => (
                <Chip key={q} label={t(q)} accessibilityLabel={t('Add {item}', { item: t(q) })} onPress={() => addHave(q)} icon={(c) => <Plus size={14} color={c} />} />
              ))}
            </ChipRow>
          </Section>

          <Section title={t('Your settings')} hint={t('Saved on this phone. They apply everywhere.')} style={styles.settings} onLayout={at('settings')}>
            <DietSettings
              diets={settings.diets}
              kenyanFirst={settings.kenyanFirst}
              onToggleDiet={toggleDiet}
              onToggleKenyan={toggleKenyanFirst}
            />
            <Pressable onPress={() => router.push('/settings')} accessibilityRole="button" hitSlop={8} style={{ marginTop: 14 }}>
              <Text style={styles.linkText}>{t('More settings: household, prices, language')}</Text>
            </Pressable>
          </Section>
        </ScrollView>

        <StickyFooter tabBelow>
          <Button
            label={n ? (n === 1 ? t('Show 1 meal') : t('Show {n} meals', { n })) : t('No matches · see what to change')}
            onPress={() => router.push({ pathname: '/results', params: { mode: 'find' } })}
          />
        </StickyFooter>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  pad: { paddingHorizontal: 20, paddingBottom: 28 },
  hdr: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  linkText: { fontFamily: FONTS.bodySemi, fontSize: 14, color: COLORS.brand },
  inputRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  input: {
    flex: 1,
    height: 46,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    backgroundColor: COLORS.white,
    fontFamily: FONTS.body,
    fontSize: 15,
    color: COLORS.ink,
  },
  addBtn: { height: 46, borderRadius: 12, paddingHorizontal: 18 },
  settings: { marginTop: 32, paddingTop: 4, borderTopWidth: 6, borderTopColor: COLORS.brandSoft },
});
