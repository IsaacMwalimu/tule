import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { List, StickyHeader } from '@/components/Layout';
import { MealRow } from '@/components/MealRow';
import { Text } from '@/components/Text';
import { COLORS } from '@/data/constants';
import { getMeal } from '@/data/meals';
import type { Meal } from '@/data/types';
import { t } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';

export default function Saved() {
  const saved = useAppStore((s) => s.saved);
  const custom = useAppStore((s) => s.customMeals);
  const meals = saved.map(getMeal).filter((m): m is Meal => !!m && !m.custom);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.pad} stickyHeaderIndices={[0]}>
        <StickyHeader>
          <Text variant="title" accessibilityRole="header">
            {t('Saved')}
          </Text>
        </StickyHeader>

        <Text variant="section" style={{ marginTop: 8 }} accessibilityRole="header">
          {t('My recipes')}
        </Text>
        <Text variant="hint" style={{ marginTop: 2, marginBottom: 10 }}>
          {custom.length
            ? t('{n} of your own recipes. They show up in Find, Pick and plans.', { n: custom.length })
            : t('Add dishes your family loves. They stay on this phone.')}
        </Text>
        {custom.length ? (
          <List>
            {custom.map((m) => (
              <MealRow key={m.id} meal={m} />
            ))}
          </List>
        ) : null}
        <Button
          label={t('Add a recipe')}
          kind="secondary"
          icon={(c) => <Plus size={18} color={c} />}
          onPress={() => router.push('/recipe')}
          style={{ marginTop: 12 }}
        />

        <Text variant="section" style={{ marginTop: 30 }} accessibilityRole="header">
          {t('Saved meals')}
        </Text>
        {meals.length ? (
          <>
            <Text variant="hint" style={{ marginTop: 2, marginBottom: 12 }}>
              {meals.length === 1 ? t('1 meal') : t('{n} meals', { n: meals.length })}
            </Text>
            <List>
              {meals.map((m) => (
                <MealRow key={m.id} meal={m} />
              ))}
            </List>
          </>
        ) : (
          <EmptyState title={t('Nothing saved yet')} body={t('Tap the heart on any meal to keep it here.')} seed="saved-empty">
            <Button label={t('Find a meal')} kind="muted" onPress={() => router.navigate('/find')} style={{ width: 220 }} />
          </EmptyState>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  pad: { paddingHorizontal: 20, paddingBottom: 28 },
});
