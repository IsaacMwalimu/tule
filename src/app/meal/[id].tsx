import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Check, Clock, Globe, Heart, Pencil, Recycle, ShoppingBag, Users, UtensilsCrossed, Wallet } from 'lucide-react-native';
import { useState } from 'react';
import { Image } from 'expo-image';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, IconButton } from '@/components/Button';
import { ChipRow, Tag } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { List, StickyFooter } from '@/components/Layout';
import { LogSheet } from '@/components/LogSheet';
import { Plate } from '@/components/Plate';
import { Stepper } from '@/components/Stepper';
import { Text } from '@/components/Text';
import { COLORS, FONTS, FOOD_GROUPS } from '@/data/constants';
import { QUANTITIES } from '@/data/food';
import { BATCH, NEXT } from '@/data/leftovers';
import { getMeal } from '@/data/meals';
import { MEAL_PHOTOS } from '@/data/photos';
import { costOf } from '@/lib/cost';
import { t } from '@/lib/i18n';
import { hasIngredient } from '@/lib/match';
import { formatQty } from '@/lib/quantity';
import { useAppStore, useUiStore } from '@/lib/store';

export default function MealDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const meal = getMeal(id);
  const saved = useAppStore((s) => s.saved.includes(id));
  const toggleSaved = useAppStore((s) => s.toggleSaved);
  const have = useUiStore((s) => s.find.have);
  const setFind = useUiStore((s) => s.setFind);
  const showToast = useUiStore((s) => s.showToast);
  const household = useAppStore((s) => s.settings.household);
  const [sheet, setSheet] = useState(false);
  // How many people this cooking is for. Starts at the household size; changing it here only
  // affects this meal, not Settings.
  const [people, setPeople] = useState(household);

  if (!meal) {
    return (
      <SafeAreaView style={styles.safe}>
        <EmptyState title={t('Meal not found')} body={t('It may have been removed.')}>
          <Button label={t('Go back')} kind="muted" onPress={() => router.back()} style={{ width: 200 }} />
        </EmptyState>
      </SafeAreaView>
    );
  }

  const photo = meal.photoUri ? undefined : MEAL_PHOTOS[meal.id];
  const next = NEXT[meal.id];
  const nextMeal = next ? getMeal(next.to) : undefined;
  const batch = BATCH.has(meal.id);
  const toBuy = meal.ingredients.filter((i) => !hasIngredient(i, have));

  const toggleHave = (ing: string) => {
    if (hasIngredient(ing, have)) setFind({ have: have.filter((h) => !hasIngredient(ing, [h])) });
    else setFind({ have: [...have, ing] });
  };

  const onSave = () => {
    toggleSaved(meal.id);
    showToast(saved ? t('Removed from saved') : t('Added to Saved'));
  };

  return (
    <View style={styles.safe}>
      {/* Pinned top bar: stays put while the page scrolls. */}
      <SafeAreaView edges={['top']} style={styles.topbar}>
        <View style={styles.bar}>
          <IconButton onPress={() => router.back()} accessibilityLabel={t('Back')}>
            <ArrowLeft size={20} color={COLORS.ink} />
          </IconButton>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {meal.custom ? (
              <IconButton onPress={() => router.push({ pathname: '/recipe', params: { id: meal.id } })} accessibilityLabel={t('Edit recipe')}>
                <Pencil size={19} color={COLORS.ink} />
              </IconButton>
            ) : null}
            <IconButton onPress={onSave} accessibilityLabel={saved ? t('Remove from saved') : t('Save')} selected={saved}>
              <Heart size={20} color={saved ? COLORS.chilli : COLORS.ink} fill={saved ? COLORS.chilli : 'none'} />
            </IconButton>
          </View>
        </View>
      </SafeAreaView>
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
        <View style={styles.hero}>
          {meal.photoUri ? (
            <View style={styles.heroPhotoWrap}>
              <Image source={{ uri: meal.photoUri }} style={styles.heroPhoto} contentFit="cover" transition={200} accessible alt={t('Photo of {meal}', { meal: meal.name })} />
            </View>
          ) : photo ? (
            <View style={styles.heroPhotoWrap}>
              <Image
                source={photo.src}
                style={styles.heroPhoto}
                contentFit="cover"
                transition={200}
                accessible
                alt={t('Photo of {meal}', { meal: meal.name })}
              />
              <Pressable
                onPress={() => Linking.openURL(photo.credit.page)}
                accessibilityRole="link"
                accessibilityLabel={t('Photo credit: {author}, {license}. Opens the source page.', { author: photo.credit.author, license: photo.credit.license })}
                hitSlop={8}
              >
                <Text variant="caption" style={styles.credit} numberOfLines={1}>
                  {t('Photo')}: {photo.credit.author} · {photo.credit.license} · Wikimedia Commons
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.heroPlate}>
              <Plate meal={meal} size={236} />
            </View>
          )}
        </View>

        <View style={styles.pad}>
          <Text variant="title" accessibilityRole="header">
            {meal.name}
          </Text>
          <Text variant="lead" style={{ marginTop: 8 }}>
            {meal.desc}
          </Text>

          <View style={styles.facts}>
            <View style={styles.fact}>
              <View style={styles.factK}>
                <Clock size={13} color={COLORS.grey} />
                <Text variant="caption">{t('Time')}</Text>
              </View>
              <Text variant="label">{t('{n} min', { n: meal.time })}</Text>
            </View>
            <View style={[styles.fact, styles.factDiv]}>
              <View style={styles.factK}>
                <Wallet size={13} color={COLORS.grey} />
                <Text variant="caption">{t('Cost per person')}</Text>
              </View>
              <Text variant="label">KSh {costOf(meal)}</Text>
            </View>
            <View style={[styles.fact, styles.factDiv]}>
              <View style={styles.factK}>
                <Globe size={13} color={COLORS.grey} />
                <Text variant="caption">{t('Cuisine')}</Text>
              </View>
              <Text variant="label">{t(meal.cuisine)}</Text>
            </View>
          </View>

          <View style={{ marginTop: 14 }}>
            <ChipRow>
              {meal.groups.map((g) => (
                <Tag key={g} label={FOOD_GROUPS.find((x) => x.id === g)!.label} />
              ))}
            </ChipRow>
          </View>

          <Text variant="section" style={{ marginTop: 28 }} accessibilityRole="header">
            {t('Ingredients')}
          </Text>

          <View style={styles.serves}>
            <View style={styles.servesIcon}>
              <Users size={20} color={COLORS.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="label">{people > 1 ? t('Serves {n} people', { n: people }) : t('Serves 1 person')}</Text>
              <Text variant="caption" style={{ marginTop: 2 }}>
                {t('About KSh {total} in total', { total: costOf(meal) * people })}
              </Text>
            </View>
            <Stepper value={people} onChange={setPeople} max={20} label={t('People this meal serves')} />
          </View>

          <Text variant="hint" style={{ marginTop: 12, marginBottom: 12 }}>
            {have.length ? t('Tap an item to mark it.') : t('Tap what you already have.')}
            {' '}
            {people > 1 ? t('Amounts are for {n} people.', { n: people }) : t('Amounts are for 1 person.')}
          </Text>
          <List>
            {meal.ingredients.map((ing) => {
              const h = hasIngredient(ing, have);
              const q = QUANTITIES[ing];
              const amount = q && !meal.custom ? formatQty({ unit: q.unit, amount: q.amount * people }) : '';
              return (
                <Pressable
                  key={ing}
                  onPress={() => toggleHave(ing)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t(ing)}${amount ? `, ${amount}` : ''}: ${h ? t('You have this') : t('Buy')}`}
                  style={({ pressed }) => [styles.irow, pressed && { opacity: 0.7 }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text>{t(ing)}</Text>
                    {amount ? <Text variant="caption">{t('About {amount}', { amount })}</Text> : null}
                  </View>
                  <View style={styles.st}>
                    {h ? <Check size={15} color={COLORS.leaf} /> : <ShoppingBag size={15} color={COLORS.chilli} />}
                    <Text style={[styles.stText, { color: h ? COLORS.leaf : COLORS.chilli }]}>{h ? t('You have this') : t('Buy')}</Text>
                  </View>
                </Pressable>
              );
            })}
          </List>
          <Text variant="caption" style={{ marginTop: 8 }}>
            {t('Plus salt, oil and water.')}
          </Text>

          <View style={styles.toBuy}>
            <View style={styles.toBuyHead}>
              <ShoppingBag size={16} color={COLORS.ink} />
              <Text style={styles.toBuyTitle}>{t('To buy')}</Text>
            </View>
            <Text variant="hint" style={{ fontSize: 14 }}>
              {toBuy.length ? toBuy.map((i) => t(i)).join(', ') : t('Nothing. You have everything.')}
            </Text>
          </View>

          <Text variant="section" style={{ marginTop: 28, marginBottom: 6 }} accessibilityRole="header">
            {t('How to make it')}
          </Text>
          {meal.steps.map((s, i) => (
            <View key={i} style={styles.step}>
              <View style={styles.stepNum}>
                <Text style={styles.stepNumText}>{i + 1}</Text>
              </View>
              <Text style={{ flex: 1 }}>{s}</Text>
            </View>
          ))}

          {next || batch ? (
            <View style={styles.tip}>
              <View style={styles.toBuyHead}>
                <Recycle size={16} color={COLORS.leaf} />
                <Text style={[styles.toBuyTitle, { color: COLORS.leaf }]}>{t('Cook once, eat twice')}</Text>
              </View>
              <Text variant="hint" style={{ fontSize: 14 }}>
                {next ? t(next.tip) : t('This keeps well. Cook a double pot and have it for lunch tomorrow.')}
              </Text>
              {nextMeal ? (
                <Pressable
                  onPress={() => router.push({ pathname: '/meal/[id]', params: { id: nextMeal.id } })}
                  accessibilityRole="button"
                  hitSlop={6}
                  style={{ marginTop: 8 }}
                >
                  <Text style={styles.tipLink}>{t('See {meal}', { meal: nextMeal.name })}</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
      </ScrollView>

      <StickyFooter>
        <Button label={t('I ate this')} onPress={() => setSheet(true)} icon={(c) => <UtensilsCrossed size={18} color={c} />} />
      </StickyFooter>

      <LogSheet meal={meal} visible={sheet} onClose={() => setSheet(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  hero: { backgroundColor: COLORS.brandSoft, paddingBottom: 28 },
  topbar: { backgroundColor: COLORS.brandSoft, zIndex: 2 },
  bar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 12, paddingBottom: 8 },
  heroPlate: { alignItems: 'center' },
  heroPhotoWrap: { paddingHorizontal: 16 },
  heroPhoto: { width: '100%', aspectRatio: 4 / 3, borderRadius: 16, backgroundColor: COLORS.white },
  credit: { marginTop: 8, fontSize: 11, color: COLORS.grey },
  pad: { paddingHorizontal: 20, paddingTop: 20 },
  facts: {
    flexDirection: 'row',
    marginTop: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.line,
  },
  fact: { flex: 1, paddingVertical: 12, gap: 3 },
  factDiv: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: COLORS.line, paddingLeft: 14 },
  factK: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  serves: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  servesIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  irow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  st: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stText: { fontFamily: FONTS.bodySemi, fontSize: 13 },
  toBuy: {
    marginTop: 18,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  toBuyHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  toBuyTitle: { fontFamily: FONTS.bodySemi, fontSize: 14, color: COLORS.ink },
  step: {
    flexDirection: 'row',
    gap: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  stepNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: { fontFamily: FONTS.bodySemi, fontSize: 13, color: COLORS.white },
  tip: {
    marginTop: 22,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: '#EAF4EE',
  },
  tipLink: { fontFamily: FONTS.bodySemi, fontSize: 14, color: COLORS.brand },
});
