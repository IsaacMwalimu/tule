import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Check, Share2, Square, SquareCheck } from 'lucide-react-native';
import { useMemo } from 'react';
import { FlatList, Platform, Pressable, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, IconButton } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { StickyFooter } from '@/components/Layout';
import { Text } from '@/components/Text';
import { COLORS, FONTS } from '@/data/constants';
import { rangeLabel } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { blockCount, blockDays, shoppingList } from '@/lib/planner';
import { formatQty } from '@/lib/quantity';
import { useAppStore, useUiStore } from '@/lib/store';

/** Shopping list for one week of the plan. Ticks are saved with the plan. */
export default function Shopping() {
  const params = useLocalSearchParams<{ block?: string }>();
  const plan = useAppStore((s) => s.plan);
  const household = useAppStore((s) => s.settings.household);
  const toggle = useAppStore((s) => s.toggleShoppingItem);
  const clearTicks = useAppStore((s) => s.clearShoppingTicks);
  const showToast = useUiStore((s) => s.showToast);

  const block = plan ? Math.min(Math.max(0, Number(params.block) || 0), blockCount(plan) - 1) : 0;
  const items = useMemo(() => (plan ? shoppingList(plan, block, household) : []), [plan, block, household]);

  if (!plan) {
    return (
      <SafeAreaView style={styles.safe}>
        <EmptyState title={t('No plan yet')} body={t('Make a plan first and its shopping list appears here.')} />
      </SafeAreaView>
    );
  }

  const days = blockDays(plan, block);
  const range = rangeLabel(days[0].date, days[days.length - 1].date);
  const isTicked = (name: string) => plan.checked.includes(`${block}:${name}`);
  const done = items.filter((i) => isTicked(i.name)).length;

  // Ticks are stored as you tap; this confirms it and returns to the plan.
  const onSave = () => {
    showToast(
      done === items.length && items.length
        ? t('Shopping list saved. All done!')
        : t('Shopping list saved · {done} of {n} ticked', { done, n: items.length }),
    );
    if (router.canGoBack()) router.back();
    else router.replace('/plan');
  };

  // Plain text for WhatsApp or SMS. Items already ticked are left out.
  const onShare = async () => {
    const left = items.filter((i) => !isTicked(i.name));
    const lines = left.map((i) => `• ${t(i.name)}${i.qty ? ` – ${formatQty(i.qty)}` : ''}`);
    const head = t('Tule shopping list, {range}', { range }) + (household > 1 ? ` (${t('for {n} people', { n: household })})` : '');
    const message = [head, '', ...lines, '', t('Plus salt, oil and water.')].join('\n');
    try {
      const nav = globalThis.navigator as (Navigator & { share?: unknown }) | undefined;
      if (Platform.OS === 'web' && !nav?.share) {
        await nav?.clipboard?.writeText(message);
        showToast(t('List copied. Paste it into WhatsApp or SMS.'));
        return;
      }
      await Share.share({ message, title: t('Shopping list') });
    } catch {
      showToast(t('Could not share the list.'));
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topbar}>
        <IconButton onPress={() => router.back()} accessibilityLabel={t('Back')}>
          <ArrowLeft size={20} color={COLORS.ink} />
        </IconButton>
        <IconButton onPress={onShare} accessibilityLabel={t('Share the list')}>
          <Share2 size={19} color={COLORS.brand} />
        </IconButton>
      </View>
      <FlatList
        data={items}
        keyExtractor={(i) => i.name}
        contentContainerStyle={styles.pad}
        ListHeaderComponent={
          <View style={{ marginBottom: 12 }}>
            <Text variant="title" accessibilityRole="header">
              {t('Shopping list')}
            </Text>
            <Text variant="hint" style={{ marginTop: 4 }}>
              {blockCount(plan) > 1 ? `${t('Week {n}', { n: block + 1 })} · ` : ''}
              {range} · {t('{done} of {n} ticked', { done, n: items.length })}
            </Text>
            <Text variant="caption" style={{ marginTop: 6 }}>
              {household > 1
                ? t('Amounts are for {n} people and rounded up. Change this in Settings.', { n: household })
                : t('Amounts are for 1 person and rounded up. Change this in Settings.')}
            </Text>
            <View style={styles.actions}>
              <Pressable onPress={onShare} accessibilityRole="button" hitSlop={8} style={styles.linkBtn}>
                <Share2 size={15} color={COLORS.brand} />
                <Text style={styles.link}>{t('Share on WhatsApp or SMS')}</Text>
              </Pressable>
              {done ? (
                <Pressable onPress={() => clearTicks(block)} accessibilityRole="button" hitSlop={8}>
                  <Text style={styles.link}>{t('Clear ticks')}</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const key = `${block}:${item.name}`;
          const on = isTicked(item.name);
          const amount = item.qty ? formatQty(item.qty) : '';
          return (
            <Pressable
              onPress={() => toggle(key)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`${t(item.name)}${amount ? `, ${amount}` : ''}, ${t('for {n} meals', { n: item.count })}`}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
            >
              {on ? <SquareCheck size={22} color={COLORS.leaf} /> : <Square size={22} color={COLORS.grey} />}
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, on && styles.done]}>{t(item.name)}</Text>
                <Text variant="caption" numberOfLines={1}>
                  {item.meals.join(', ')}
                </Text>
              </View>
              <Text style={[styles.amount, on && styles.doneAmount]}>{amount || `×${item.count}`}</Text>
            </Pressable>
          );
        }}
        ListFooterComponent={
          <Text variant="caption" style={{ marginTop: 10 }}>
            {t('Plus salt, oil and water.')}
          </Text>
        }
      />
      <StickyFooter>
        <Button label={t('Save list')} icon={(c) => <Check size={18} color={c} />} onPress={onSave} />
      </StickyFooter>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  topbar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6 },
  pad: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 40 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 10, flexWrap: 'wrap' },
  linkBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  name: { fontFamily: FONTS.bodyMedium, fontSize: 16, color: COLORS.ink },
  done: { color: COLORS.grey, textDecorationLine: 'line-through' },
  amount: { fontFamily: FONTS.bodySemi, fontSize: 14, color: COLORS.brand, maxWidth: 110, textAlign: 'right' },
  doneAmount: { color: COLORS.grey },
  link: { fontFamily: FONTS.bodySemi, fontSize: 14, color: COLORS.brand },
});
