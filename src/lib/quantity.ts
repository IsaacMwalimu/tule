import type { Qty } from '@/data/food';
import { t } from './i18n';

const up = (x: number, step: number) => Math.ceil(x / step - 1e-9) * step;
const num = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(x < 10 ? 2 : 1).replace(/\.?0+$/, ''));

/** "About 1.5 kg", "3 bunches", "12". Rounded up so you never buy too little. */
export function formatQty(q: Qty): string {
  const a = q.amount;
  switch (q.unit) {
    case 'g':
      return a < 1000 ? `${up(a, 50)} g` : `${num(up(a / 1000, 0.25))} kg`;
    case 'ml':
      return a < 1000 ? `${up(a, 50)} ml` : `${num(up(a / 1000, 0.25))} ${t('litres')}`;
    case 'pc':
      // You buy whole avocados, eggs and lemons.
      return String(Math.max(1, up(a, 1)));
    case 'bunch': {
      const n = up(a, 0.5);
      return n <= 1 ? t('{n} bunch', { n: num(n) }) : t('{n} bunches', { n: num(n) });
    }
    case 'tsp':
      return t('{n} tsp', { n: num(up(a, 0.5)) });
    case 'tbsp':
      return t('{n} tbsp', { n: num(up(a, 0.5)) });
    case 'clove': {
      const n = up(a, 1);
      return n === 1 ? t('1 clove') : t('{n} cloves', { n });
    }
    case 'slice': {
      const loaves = Math.max(1, Math.ceil(a / 16));
      return loaves === 1 ? t('1 loaf') : t('{n} loaves', { n: loaves });
    }
    case 'tin': {
      const n = up(a, 1);
      return n === 1 ? t('1 tin') : t('{n} tins', { n });
    }
  }
}
