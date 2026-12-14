import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { setCustomMeals } from '@/data/meals';
import type { DietId, FindFilters, Lang, LogEntry, Meal, MealType, MoodId, Plan, Reminder, Settings, StapleId } from '@/data/types';
import { setPrices } from './cost';
import { addDays, defaultMealType, today } from './dates';
import { normIngredient } from './match';
import { setLang } from './i18n';
import { swapPlanMeal } from './planner';

/* -------------------------------------------------------------------------
   Persisted app data: settings, saved meals and the meal log.
   Stored on the phone (AsyncStorage). If the person signs in, lib/account.ts also backs it up.
   ------------------------------------------------------------------------- */

interface AppState {
  settings: Settings;
  onboarded: boolean;
  saved: string[];
  log: LogEntry[];
  seeded: boolean;
  /** The current week or month plan, if any. */
  plan: Plan | null;
  /** Recipes the user added on this phone. */
  customMeals: Meal[];

  setPlan: (plan: Plan | null) => void;
  swapInPlan: (dayIndex: number, slot: MealType) => void;
  toggleShoppingItem: (key: string) => void;
  clearShoppingTicks: (block: number) => void;

  setHousehold: (n: number) => void;
  setLanguage: (lang: Lang) => void;
  setReminder: (r: Reminder) => void;
  setPrice: (id: StapleId, price: number | null) => void;
  resetPrices: () => void;
  saveCustomMeal: (meal: Meal) => void;
  deleteCustomMeal: (id: string) => void;

  completeOnboarding: (settings?: Partial<Settings>) => void;
  toggleDiet: (d: DietId) => void;
  toggleKenyanFirst: () => void;
  toggleSaved: (id: string) => void;
  logMeal: (mealId: string, slot: MealType) => void;
  seedSample: () => void;
  clearSample: () => void;
}

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

/** A sample week so the Week tab has something to show on first launch. */
function sampleWeek(): LogEntry[] {
  const t = today();
  const plan: [number, Partial<Record<MealType, string>>][] = [
    [-6, { breakfast: 'mandazi-chai', lunch: 'ugali-sukuma-beef', dinner: 'rice-beans' }],
    [-5, { breakfast: 'mandazi-chai', lunch: 'githeri', dinner: 'ugali-sukuma', snack: 'mahindi-choma' }],
    [-4, { breakfast: 'mandazi-chai', lunch: 'chapati-ndengu', dinner: 'beef-rice' }],
    [-3, { breakfast: 'mandazi-chai', lunch: 'pilau', dinner: 'ugali-sukuma' }],
    [-2, { breakfast: 'mandazi-chai', lunch: 'rice-beans', dinner: 'mukimo-beef', snack: 'njugu' }],
    [-1, { breakfast: 'mandazi-chai', lunch: 'ugali-tilapia', dinner: 'cabbage-rice' }],
    [0, { breakfast: 'uji-wimbi' }],
  ];
  return plan.flatMap(([off, slots]) =>
    (Object.entries(slots) as [MealType, string][]).map(([slot, mealId]) => ({
      date: addDays(t, off),
      slot,
      mealId,
      sample: true,
    })),
  );
}

export const DEFAULT_SETTINGS: Settings = {
  diets: [],
  kenyanFirst: true,
  household: 1,
  lang: 'en',
  reminder: { on: false, hour: 17, minute: 0 },
  prices: {},
};

/** Fill in settings added in later versions so older saved data keeps working. */
export function withDefaults(s: Partial<Settings> | undefined): Settings {
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    reminder: { ...DEFAULT_SETTINGS.reminder, ...s?.reminder },
    prices: { ...s?.prices },
  };
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_SETTINGS,
      onboarded: false,
      saved: [],
      log: [],
      seeded: false,
      plan: null,
      customMeals: [],

      setHousehold: (n) =>
        set((s) => ({ settings: { ...s.settings, household: Math.min(12, Math.max(1, Math.round(n))) } })),
      setLanguage: (lang) => set((s) => ({ settings: { ...s.settings, lang } })),
      setReminder: (reminder) => set((s) => ({ settings: { ...s.settings, reminder } })),
      setPrice: (id, price) =>
        set((s) => {
          const prices = { ...s.settings.prices };
          if (price == null || !Number.isFinite(price) || price <= 0) delete prices[id];
          else prices[id] = Math.round(price);
          return { settings: { ...s.settings, prices, pricesUpdated: today() } };
        }),
      resetPrices: () => set((s) => ({ settings: { ...s.settings, prices: {}, pricesUpdated: undefined } })),
      // A new settings object makes every screen that depends on settings recompute its lists.
      saveCustomMeal: (meal) =>
        set((s) => ({
          customMeals: [...s.customMeals.filter((m) => m.id !== meal.id), { ...meal, custom: true }],
          settings: { ...s.settings },
        })),
      deleteCustomMeal: (id) =>
        set((s) => ({
          customMeals: s.customMeals.filter((m) => m.id !== id),
          saved: s.saved.filter((x) => x !== id),
          settings: { ...s.settings },
        })),

      setPlan: (plan) => set({ plan }),
      swapInPlan: (dayIndex, slot) => {
        const { plan, settings } = get();
        if (plan) set({ plan: swapPlanMeal(plan, dayIndex, slot, settings) });
      },
      toggleShoppingItem: (key) =>
        set((s) => (s.plan ? { plan: { ...s.plan, checked: toggle(s.plan.checked, key) } } : {})),
      clearShoppingTicks: (block) =>
        set((s) =>
          s.plan ? { plan: { ...s.plan, checked: s.plan.checked.filter((k) => !k.startsWith(`${block}:`)) } } : {},
        ),

      completeOnboarding: (settings) =>
        set((s) => ({ onboarded: true, settings: settings ? withDefaults({ ...s.settings, ...settings }) : s.settings })),
      toggleDiet: (d) => set((s) => ({ settings: { ...s.settings, diets: toggle(s.settings.diets, d) } })),
      toggleKenyanFirst: () =>
        set((s) => ({ settings: { ...s.settings, kenyanFirst: !s.settings.kenyanFirst } })),
      toggleSaved: (id) => set((s) => ({ saved: toggle(s.saved, id) })),
      logMeal: (mealId, slot) => {
        const t = today();
        set((s) => ({
          log: [...s.log.filter((e) => !(e.date === t && e.slot === slot)), { date: t, slot, mealId, sample: false }],
        }));
      },
      seedSample: () => {
        if (get().seeded) return;
        set((s) => ({ seeded: true, log: [...s.log, ...sampleWeek()] }));
      },
      clearSample: () => set((s) => ({ log: s.log.filter((e) => !e.sample) })),
    }),
    {
      name: 'tule-v1',
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ settings, onboarded, saved, log, seeded, plan, customMeals }) => ({
        settings,
        onboarded,
        saved,
        log,
        seeded,
        plan,
        customMeals,
      }),
      // v1 had only diets and kenyanFirst in settings, and no custom recipes.
      migrate: (persisted) => {
        const p = (persisted ?? {}) as Partial<AppState>;
        return { ...p, settings: withDefaults(p.settings), customMeals: p.customMeals ?? [] } as AppState;
      },
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppState>;
        return { ...current, ...p, settings: withDefaults(p.settings), customMeals: p.customMeals ?? [] };
      },
    },
  ),
);

/**
 * Keep the plain modules (meal costs, language, custom recipes) in step with the store.
 * They are read by pure functions that have no access to React.
 */
function syncRuntime(s: Pick<AppState, 'settings' | 'customMeals'>) {
  setPrices(s.settings.prices);
  setLang(s.settings.lang);
  setCustomMeals(s.customMeals);
}
syncRuntime(useAppStore.getState());
useAppStore.subscribe(syncRuntime);

/** True once saved data has loaded from the phone. */
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(() => useAppStore.persist.hasHydrated());
  useEffect(() => {
    const unsub = useAppStore.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useAppStore.persist.hasHydrated());
    return unsub;
  }, []);
  return hydrated;
}

/* -------------------------------------------------------------------------
   Session state: Find filters, Pick and toasts. Only "What I have at home" is persisted.
   Reset clears the other filters but never the persisted settings or the pantry.
   ------------------------------------------------------------------------- */

export function freshFilters(type = defaultMealType()): FindFilters {
  return { type, moods: [], budget: 'any', time: 'any', have: [] };
}

const capFirst = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

interface UiState {
  find: FindFilters;
  setFind: (patch: Partial<FindFilters>) => void;
  toggleMood: (m: MoodId) => void;
  addHave: (raw: string) => void;
  removeHave: (item: string) => void;
  resetFind: (type?: MealType) => void;
  clearHave: () => void;

  toast: { msg: string; key: number } | null;
  showToast: (msg: string) => void;
}

export const useUiStore = create<UiState>()(
  persist(
  (set) => ({
  find: freshFilters(),
  setFind: (patch) => set((s) => ({ find: { ...s.find, ...patch } })),
  toggleMood: (m) => set((s) => ({ find: { ...s.find, moods: toggle(s.find.moods, m) } })),
  addHave: (raw) =>
    set((s) => {
      const have = [...s.find.have];
      raw
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)
        .forEach((v) => {
          if (!have.some((h) => normIngredient(h) === normIngredient(v))) have.push(capFirst(v));
        });
      return { find: { ...s.find, have } };
    }),
  removeHave: (item) => set((s) => ({ find: { ...s.find, have: s.find.have.filter((h) => h !== item) } })),
  resetFind: (type) => set((s) => ({ find: { ...freshFilters(type), have: s.find.have } })),
  clearHave: () => set((s) => ({ find: { ...s.find, have: [] } })),

  toast: null,
  showToast: (msg) => set({ toast: { msg, key: Date.now() } }),
  }),
  {
    // Only "What I have at home" is remembered between visits; the other filters start fresh.
    name: 'tule-pantry-v1',
    version: 1,
    storage: createJSONStorage(() => AsyncStorage),
    partialize: (s) => ({ have: s.find.have }),
    merge: (persisted, current) => {
      const have = (persisted as { have?: string[] } | undefined)?.have;
      return { ...current, find: { ...current.find, have: Array.isArray(have) ? have : [] } };
    },
  },
  ),
);
