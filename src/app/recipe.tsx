import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Camera, Check, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, IconButton } from '@/components/Button';
import { Chip, ChipRow } from '@/components/Chip';
import { Section, StickyFooter } from '@/components/Layout';
import { Text } from '@/components/Text';
import { Toggle } from '@/components/Toggle';
import { COLORS, DIETS, FONTS, FOOD_GROUPS, MEAL_TYPES } from '@/data/constants';
import type { DietId, GroupId, Meal, MealType } from '@/data/types';
import { t } from '@/lib/i18n';
import { deleteRecipePhoto, pickRecipePhoto } from '@/lib/photos';
import { useAppStore, useUiStore } from '@/lib/store';

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
/** Steps: one per line (steps may contain commas). */
const stepLines = (s: string) =>
  s
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
/** Ingredients: one per line, or separated by commas. */
const lines = (s: string) =>
  s
    .split(/\n|,/)
    .map((x) => x.trim())
    .filter(Boolean);

/** A simple drawn plate for recipes without a photo, coloured by food group. */
function lookFor(groups: GroupId[]): Meal['look'] {
  const look: Meal['look'] = [];
  if (groups.includes('starch')) look.push(['mound', '#F1EAD6']);
  if (groups.includes('protein')) look.push(['stew', '#8A4B2A']);
  if (groups.includes('veg')) look.push(['greens', '#3E7B3B']);
  if (groups.includes('fruit')) look.push(['fruit', '#F2A23A']);
  if (!look.length) look.push(['bowl', '#D9C6A0']);
  return look.slice(0, 3);
}

function Field(props: { label: string; value: string; onChangeText: (s: string) => void; placeholder?: string; multiline?: boolean; numeric?: boolean }) {
  return (
    <View style={{ marginTop: 14 }}>
      <Text variant="label">{props.label}</Text>
      <TextInput
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        placeholderTextColor={COLORS.grey}
        multiline={props.multiline}
        keyboardType={props.numeric ? 'number-pad' : 'default'}
        accessibilityLabel={props.label}
        style={[styles.input, props.multiline && styles.multi]}
      />
    </View>
  );
}

/** Add or edit one of the user's own recipes. Stored on this phone only. */
export default function RecipeEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useAppStore((s) => (id ? s.customMeals.find((m) => m.id === id) : undefined));
  const save = useAppStore((s) => s.saveCustomMeal);
  const remove = useAppStore((s) => s.deleteCustomMeal);
  const showToast = useUiStore((s) => s.showToast);

  const [name, setName] = useState(existing?.name ?? '');
  const [desc, setDesc] = useState(existing?.desc ?? '');
  const [slots, setSlots] = useState<MealType[]>(existing?.slots ?? ['dinner']);
  const [time, setTime] = useState(existing ? String(existing.time) : '');
  const [cost, setCost] = useState(existing ? String(existing.cost) : '');
  const [groups, setGroups] = useState<GroupId[]>(existing?.groups ?? []);
  const [diets, setDiets] = useState<DietId[]>(
    existing
      ? DIETS.filter((d) =>
          d.id === 'glutenfree' ? existing.diet.glutenFree : existing.diet[d.id as 'vegetarian' | 'vegan' | 'halal'],
        ).map((d) => d.id)
      : [],
  );
  const [kenyan, setKenyan] = useState(existing?.kenyan ?? true);
  const [ingredients, setIngredients] = useState(existing?.ingredients.join('\n') ?? '');
  const [steps, setSteps] = useState(existing?.steps.join('\n') ?? '');
  const [photo, setPhoto] = useState<string | undefined>(existing?.photoUri);
  const [error, setError] = useState('');

  const choosePhoto = async () => {
    try {
      const uri = await pickRecipePhoto();
      if (uri) {
        if (photo && photo !== existing?.photoUri) deleteRecipePhoto(photo);
        setPhoto(uri);
      }
    } catch {
      showToast(t('Could not add that photo. Try another one.'));
    }
  };

  const onSave = () => {
    const ing = lines(ingredients);
    if (!name.trim()) return setError(t('Give your recipe a name.'));
    if (!slots.length) return setError(t('Choose at least one meal time.'));
    if (!ing.length) return setError(t('Add at least one ingredient.'));
    const vegan = diets.includes('vegan');
    const meal: Meal = {
      id: existing?.id ?? `my-${Date.now().toString(36)}`,
      name: name.trim(),
      desc: desc.trim() || t('One of my recipes.'),
      cuisine: kenyan ? 'Kenyan' : t('Home cooking'),
      kenyan,
      treat: false,
      time: Math.max(1, Math.round(Number(time) || 30)),
      cost: Math.max(0, Math.round(Number(cost) || 0)),
      moods: [],
      diet: {
        vegan,
        vegetarian: vegan || diets.includes('vegetarian'),
        glutenFree: diets.includes('glutenfree'),
        halal: diets.includes('halal'),
      },
      groups: groups.length ? groups : ['starch'],
      slots,
      ingredients: ing,
      steps: stepLines(steps),
      look: lookFor(groups),
      custom: true,
      photoUri: photo,
    };
    if (existing?.photoUri && existing.photoUri !== photo) deleteRecipePhoto(existing.photoUri);
    save(meal);
    showToast(existing ? t('Recipe updated') : t('Recipe added. It now shows up in Find, Pick and plans.'));
    router.back();
  };

  const onDelete = () => {
    if (!existing) return;
    const go = () => {
      deleteRecipePhoto(existing.photoUri);
      remove(existing.id);
      showToast(t('Recipe deleted'));
      router.dismissTo('/settings');
    };
    const msg = t('Delete "{name}"? This cannot be undone.', { name: existing.name });
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(msg)) go();
    } else {
      Alert.alert(t('Delete recipe'), msg, [
        { text: t('Cancel'), style: 'cancel' },
        { text: t('Delete'), style: 'destructive', onPress: go },
      ]);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topbar}>
        <IconButton onPress={() => router.back()} accessibilityLabel={t('Back')}>
          <ArrowLeft size={20} color={COLORS.ink} />
        </IconButton>
        {existing ? (
          <IconButton onPress={onDelete} accessibilityLabel={t('Delete recipe')}>
            <Trash2 size={20} color={COLORS.chilli} />
          </IconButton>
        ) : null}
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
          <Text variant="title" accessibilityRole="header">
            {existing ? t('Edit recipe') : t('Add a recipe')}
          </Text>
          <Text variant="hint" style={{ marginTop: 4 }}>
            {t('Saved on this phone only. It appears in Find, Pick and your plans like any other meal.')}
          </Text>

          <Pressable onPress={choosePhoto} accessibilityRole="button" accessibilityLabel={photo ? t('Change photo') : t('Add a photo')} style={styles.photo}>
            {photo ? (
              <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <View style={styles.photoEmpty}>
                <Camera size={26} color={COLORS.brand} />
                <Text style={styles.photoText}>{t('Add a photo (optional)')}</Text>
              </View>
            )}
          </Pressable>
          {photo ? (
            <Pressable onPress={() => setPhoto(undefined)} accessibilityRole="button" hitSlop={8} style={styles.removePhoto}>
              <X size={15} color={COLORS.brand} />
              <Text style={styles.linkText}>{t('Remove photo')}</Text>
            </Pressable>
          ) : null}

          <Field label={t('Name')} value={name} onChangeText={setName} placeholder={t('e.g. Grandma’s beans')} />
          <Field label={t('Short description')} value={desc} onChangeText={setDesc} placeholder={t('One line about the dish')} />

          <Section title={t('Meal time')} style={{ marginTop: 20 }}>
            <ChipRow>
              {MEAL_TYPES.map((m) => (
                <Chip key={m.id} label={m.label} selected={slots.includes(m.id)} onPress={() => setSlots((x) => toggle(x, m.id))} />
              ))}
            </ChipRow>
          </Section>

          <View style={styles.pair}>
            <View style={{ flex: 1 }}>
              <Field label={t('Minutes to make')} value={time} onChangeText={setTime} placeholder="30" numeric />
            </View>
            <View style={{ flex: 1 }}>
              <Field label={t('KSh per person')} value={cost} onChangeText={setCost} placeholder="100" numeric />
            </View>
          </View>

          <Section title={t('Food groups in it')} style={{ marginTop: 20 }}>
            <ChipRow>
              {FOOD_GROUPS.map((g) => (
                <Chip key={g.id} label={g.label} selected={groups.includes(g.id)} onPress={() => setGroups((x) => toggle(x, g.id))} />
              ))}
            </ChipRow>
          </Section>

          <Section title={t('Suitable for')} style={{ marginTop: 20 }}>
            <ChipRow>
              {DIETS.map((d) => (
                <Chip key={d.id} label={d.label} selected={diets.includes(d.id)} onPress={() => setDiets((x) => toggle(x, d.id))} />
              ))}
            </ChipRow>
          </Section>
          <View style={styles.switchRow}>
            <Text variant="label" style={{ flex: 1 }}>
              {t('Kenyan dish')}
            </Text>
            <Toggle value={kenyan} onValueChange={setKenyan} accessibilityLabel={t('Kenyan dish')} />
          </View>

          <Field
            label={t('Ingredients, one per line')}
            value={ingredients}
            onChangeText={setIngredients}
            placeholder={t('Beans\nOnions\nTomatoes')}
            multiline
          />
          <Field label={t('Steps, one per line')} value={steps} onChangeText={setSteps} placeholder={t('Boil the beans until soft.\nFry onions and tomatoes.')} multiline />

          {error ? (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
        </ScrollView>
        <StickyFooter>
          <Button label={existing ? t('Save changes') : t('Save recipe')} icon={(c) => <Check size={18} color={c} />} onPress={onSave} />
        </StickyFooter>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  topbar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6 },
  pad: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 40 },
  photo: {
    marginTop: 16,
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.brandSoft,
  },
  photoEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  photoText: { fontFamily: FONTS.bodySemi, fontSize: 15, color: COLORS.brand },
  removePhoto: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, alignSelf: 'flex-start' },
  linkText: { fontFamily: FONTS.bodySemi, fontSize: 14, color: COLORS.brand },
  input: {
    marginTop: 6,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.white,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontFamily: FONTS.body,
    fontSize: 16,
    color: COLORS.ink,
  },
  multi: { minHeight: 110, textAlignVertical: 'top' },
  pair: { flexDirection: 'row', gap: 12 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, paddingVertical: 6 },
  error: { marginTop: 14, fontFamily: FONTS.bodySemi, fontSize: 14, color: COLORS.chilli },
});
