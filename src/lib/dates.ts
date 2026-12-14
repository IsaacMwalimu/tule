import type { MealType } from '@/data/types';
import { t } from './i18n';

/** Local date as YYYY-MM-DD. */
export function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function today(): string {
  return iso(new Date());
}

export function addDays(s: string, n: number): string {
  const [y, m, d] = s.split('-').map(Number);
  return iso(new Date(y, m - 1, d + n));
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "Today", "Yesterday", or "Mon 16". */
export function dayLabel(s: string): string {
  const t0 = today();
  if (s === t0) return t('Today');
  if (s === addDays(t0, -1)) return t('Yesterday');
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${t(WEEKDAYS[dt.getDay()])} ${dt.getDate()}`;
}

/** The meal people are most likely deciding on right now. */
export function defaultMealType(d = new Date()): MealType {
  const h = d.getHours();
  if (h >= 4 && h < 11) return 'breakfast';
  if (h >= 11 && h < 15) return 'lunch';
  if (h >= 15 && h < 18) return 'snack';
  return 'dinner';
}

export function greeting(d = new Date()): string {
  const h = d.getHours();
  if (h >= 4 && h < 12) return 'Habari ya asubuhi';
  if (h >= 12 && h < 16) return 'Habari ya mchana';
  return 'Habari ya jioni';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "19 Nov" */
export function shortDate(s: string): string {
  const [, m, d] = s.split('-').map(Number);
  return `${d} ${t(MONTHS[m - 1])}`;
}

/** "18 – 24 Nov", or "28 Nov – 4 Dec" across months. */
export function rangeLabel(from: string, to: string): string {
  const [, m1, d1] = from.split('-').map(Number);
  const [, m2] = to.split('-').map(Number);
  return m1 === m2 ? `${d1} – ${shortDate(to)}` : `${shortDate(from)} – ${shortDate(to)}`;
}

/** Day of week, 0 = Sunday. */
export function weekday(s: string): number {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}
