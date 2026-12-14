/**
 * English / Kiswahili.
 *
 * Strings are written in English in the code and wrapped in t(). The English text is the key, so
 * a missing translation simply shows English. Placeholders use {name}: t('{n} meals', { n: 4 }).
 *
 * The root layout remounts the app when the language changes, so screens pick up the new
 * language without each one subscribing to it.
 *
 * Meal names, descriptions and recipe steps stay as written in meals.ts.
 */
import { SW } from '@/data/sw';
import type { Lang } from '@/data/types';

let lang: Lang = 'en';

export function setLang(next: Lang | undefined): void {
  lang = next ?? 'en';
}

export function getLang(): Lang {
  return lang;
}

export function t(en: string, vars?: Record<string, string | number>): string {
  let s = lang === 'sw' ? (SW[en] ?? en) : en;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k: string) => (vars[k] != null ? String(vars[k]) : ''));
  return s;
}

/** Locale for numbers and dates. */
export const locale = () => (lang === 'sw' ? 'sw-KE' : 'en-KE');
