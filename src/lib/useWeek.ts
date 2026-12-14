import { useMemo } from 'react';

import { weekInfo } from './match';
import { useAppStore } from './store';

/** Food group balance over the last 7 days, recomputed when the log changes. */
export function useWeek() {
  const log = useAppStore((s) => s.log);
  const diets = useAppStore((s) => s.settings.diets);
  return useMemo(() => weekInfo(log, diets), [log, diets]);
}
