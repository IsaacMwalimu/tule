/**
 * "Send today's meals on WhatsApp".
 *
 * Builds a short message with today's planned meals and what is still to buy for them, then opens
 * WhatsApp with the message ready, so the user picks the family group or person and taps send.
 * Nothing goes through a server: it is the same as typing the message yourself.
 * Without a plan, the message suggests a few meal ideas instead.
 */
import { Linking, Platform, Share } from 'react-native';

import { MEAL_TYPES } from '@/data/constants';
import { QUANTITIES } from '@/data/food';
import { getMeal } from '@/data/meals';
import { blockForDate, todaysPlan } from './planner';
import { dayLabel, defaultMealType, shortDate, today } from './dates';
import { t } from './i18n';
import { hasIngredient, ideasFor, weekInfo } from './match';
import { formatQty } from './quantity';
import { useAppStore, useUiStore } from './store';

/** True when today has meals in the current plan. */
export function hasPlanToday(): boolean {
  const day = todaysPlan(useAppStore.getState().plan, today());
  return !!day && Object.keys(day.meals).length > 0;
}

/** The message text for today. */
export function todayMessage(): string {
  const { plan, settings, log } = useAppStore.getState();
  const have = useUiStore.getState().find.have;
  const td = today();
  const head = `Tule · ${dayLabel(td)}, ${shortDate(td)}`;
  const day = todaysPlan(plan, td);
  const lines: string[] = [head, ''];

  if (plan && day && Object.keys(day.meals).length) {
    const need = new Map<string, number>();
    const block = blockForDate(plan, td);
    for (const slot of plan.slots) {
      const id = day.meals[slot];
      const m = id ? getMeal(id) : undefined;
      if (!m) continue;
      const leftover = !!day.leftover?.[slot];
      const label = MEAL_TYPES.find((x) => x.id === slot)!.label;
      lines.push(`${label}: ${m.name}${leftover ? ` (${t('leftovers')})` : ''}`);
      if (leftover) continue; // already cooked last night
      for (const ing of m.ingredients) {
        if (hasIngredient(ing, have) || plan.checked.includes(`${block}:${ing}`)) continue;
        need.set(ing, (need.get(ing) ?? 0) + (QUANTITIES[ing]?.amount ?? 0));
      }
    }
    if (need.size) {
      const people = Math.max(1, settings.household);
      const items = [...need.entries()].map(([ing, amount]) => {
        const q = QUANTITIES[ing];
        return q && amount ? `${t(ing)} ${formatQty({ unit: q.unit, amount: amount * people })}` : t(ing);
      });
      lines.push('', `${t('Still to buy')}: ${items.join(', ')}`);
    }
  } else {
    const slot = defaultMealType();
    const label = MEAL_TYPES.find((x) => x.id === slot)!.label.toLowerCase();
    const ideas = ideasFor(slot, settings, weekInfo(log, settings.diets), 3).map((x) => x.meal.name);
    lines.push(t('Ideas for {slot}', { slot: label }) + ':', ...ideas.map((n) => `• ${n}`));
  }
  lines.push('', t('Tule nini leo?'));
  return lines.join('\n');
}

/**
 * Open WhatsApp with the message ready to send. Falls back to the phone's share menu when WhatsApp
 * is not installed. Returns how it was sent.
 */
export async function sendOnWhatsApp(message: string): Promise<'whatsapp' | 'share' | 'failed'> {
  const text = encodeURIComponent(message);
  if (Platform.OS === 'web') {
    globalThis.open?.(`https://wa.me/?text=${text}`, '_blank');
    return 'whatsapp';
  }
  try {
    await Linking.openURL(`whatsapp://send?text=${text}`);
    return 'whatsapp';
  } catch {
    // WhatsApp is not installed: let the user pick another app.
  }
  try {
    await Share.share({ message });
    return 'share';
  } catch {
    return 'failed';
  }
}

/** Build today's message and send it. Shows a toast if nothing could open. */
export async function shareToday(): Promise<void> {
  const how = await sendOnWhatsApp(todayMessage());
  if (how === 'failed') useUiStore.getState().showToast(t('Could not open WhatsApp.'));
}
