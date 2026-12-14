/**
 * The signature element: every meal is drawn on a white enamel plate with a paprika rim and a
 * small chip on the rim. Ported from plate() in tule-prototype.html.
 *
 * plateSvg(look, seed) returns an SVG string (viewBox 0 0 100 100). It is deterministic for a
 * given seed, so a meal always looks the same at every size.
 */
import type { FoodShape, PlateItem } from '@/data/types';
import { COLORS } from '@/data/constants';

type Rand = () => number;

function rng(seed: string): Rand {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16;
  let g = (n >> 8) & 255;
  let b = n & 255;
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  r = Math.round(r + (t - r) * p);
  g = Math.round(g + (t - g) * p);
  b = Math.round(b + (t - b) * p);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

const f1 = (n: number) => n.toFixed(1);

function blob(x: number, y: number, r: number, R: Rand, j = 0.2, n = 10): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const rr = r * (1 - j / 2 + R() * j);
    pts.push([x + rr * Math.cos(t), y + rr * Math.sin(t)]);
  }
  const last = pts[n - 1];
  const first = pts[0];
  let d = `M${f1((last[0] + first[0]) / 2)} ${f1((last[1] + first[1]) / 2)}`;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    d += `Q${f1(p[0])} ${f1(p[1])} ${f1((p[0] + q[0]) / 2)} ${f1((p[1] + q[1]) / 2)}`;
  }
  return d + 'Z';
}

const rot = (x: number, y: number, a: number) => `transform="rotate(${f1(a)} ${f1(x)} ${f1(y)})"`;

function scatter(x: number, y: number, rad: number, R: Rand): [number, number] {
  const t = R() * Math.PI * 2;
  const d = Math.sqrt(R()) * rad;
  return [x + Math.cos(t) * d, y + Math.sin(t) * d];
}

type Drawer = (x: number, y: number, k: number, c: string, R: Rand) => string;

const FOOD: Record<FoodShape, Drawer> = {
  mound(x, y, k, c, R) {
    return (
      `<path d="${blob(x, y, 12 * k, R, 0.14)}" fill="${c}" stroke="${shade(c, -0.14)}" stroke-width=".8"/>` +
      `<path d="${blob(x - 3 * k, y - 3.5 * k, 4.5 * k, R, 0.3, 7)}" fill="#ffffff" fill-opacity=".55"/>`
    );
  },
  rice(x, y, k, c, R) {
    let s = `<path d="${blob(x, y, 12 * k, R, 0.16)}" fill="${c}" stroke="${shade(c, -0.12)}" stroke-width=".6"/>`;
    for (let i = 0; i < 22; i++) {
      const [a, b] = scatter(x, y, 10 * k, R);
      s += `<ellipse cx="${f1(a)}" cy="${f1(b)}" rx="${f1(1.3 * k)}" ry="${f1(0.5 * k)}" fill="${shade(c, -0.14)}" ${rot(a, b, R() * 180)}/>`;
    }
    return s;
  },
  greens(x, y, k, c, R) {
    let s = `<path d="${blob(x, y, 11 * k, R, 0.25)}" fill="${shade(c, -0.25)}"/>`;
    for (let i = 0; i < 9; i++) {
      const [a, b] = scatter(x, y, 7 * k, R);
      s += `<ellipse cx="${f1(a)}" cy="${f1(b)}" rx="${f1(4.2 * k)}" ry="${f1(1.9 * k)}" fill="${i % 2 ? c : shade(c, 0.18)}" ${rot(a, b, R() * 180)}/>`;
    }
    return s;
  },
  stew(x, y, k, c, R) {
    let s = `<path d="${blob(x, y, 12.5 * k, R, 0.12)}" fill="${c}"/>`;
    for (let i = 0; i < 5; i++) {
      const [a, b] = scatter(x, y, 7.5 * k, R);
      s += `<rect x="${f1(a - 2.4 * k)}" y="${f1(b - 1.9 * k)}" width="${f1(4.8 * k)}" height="${f1(3.8 * k)}" rx="${f1(1.2 * k)}" fill="${shade(c, -0.28)}" ${rot(a, b, R() * 90)}/>`;
    }
    for (let i = 0; i < 3; i++) {
      const [a, b] = scatter(x, y, 8 * k, R);
      s += `<circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(k)}" fill="#E58A3C"/>`;
    }
    return s + `<ellipse cx="${f1(x - 4 * k)}" cy="${f1(y - 6 * k)}" rx="${f1(3 * k)}" ry="${f1(1.2 * k)}" fill="#ffffff" fill-opacity=".25"/>`;
  },
  beans(x, y, k, c, R) {
    let s = `<path d="${blob(x, y, 12 * k, R, 0.14)}" fill="${shade(c, 0.32)}"/>`;
    for (let i = 0; i < 16; i++) {
      const [a, b] = scatter(x, y, 9 * k, R);
      s += `<ellipse cx="${f1(a)}" cy="${f1(b)}" rx="${f1(1.8 * k)}" ry="${f1(1.1 * k)}" fill="${c}" stroke="${shade(c, -0.25)}" stroke-width=".3" ${rot(a, b, R() * 180)}/>`;
    }
    return s;
  },
  githeri(x, y, k, c, R) {
    let s = `<path d="${blob(x, y, 13 * k, R, 0.14)}" fill="#C0743A"/>`;
    for (let i = 0; i < 26; i++) {
      const [a, b] = scatter(x, y, 10.5 * k, R);
      s +=
        i % 2 === 0
          ? `<circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(1.3 * k)}" fill="#EAC04A" stroke="#C99A2E" stroke-width=".3"/>`
          : `<ellipse cx="${f1(a)}" cy="${f1(b)}" rx="${f1(1.8 * k)}" ry="${f1(1.1 * k)}" fill="${c}" ${rot(a, b, R() * 180)}/>`;
    }
    for (let i = 0; i < 4; i++) {
      const [a, b] = scatter(x, y, 9 * k, R);
      s += `<circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(0.9 * k)}" fill="#E58A3C"/>`;
    }
    return s;
  },
  flat(x, y, k, c, R) {
    let s =
      `<circle cx="${f1(x + 2 * k)}" cy="${f1(y + 1.5 * k)}" r="${f1(12.5 * k)}" fill="${shade(c, -0.08)}" stroke="${shade(c, -0.22)}" stroke-width=".6"/>` +
      `<circle cx="${f1(x - k)}" cy="${f1(y - k)}" r="${f1(12.5 * k)}" fill="${c}" stroke="${shade(c, -0.18)}" stroke-width=".6"/>`;
    for (let i = 0; i < 9; i++) {
      const [a, b] = scatter(x - k, y - k, 10 * k, R);
      s += `<path d="${blob(a, b, (0.8 + R() * 1.1) * k, R, 0.5, 6)}" fill="${shade(c, -0.32)}" fill-opacity=".65"/>`;
    }
    return s;
  },
  egg(x, y, k, c, R) {
    return (
      `<path d="${blob(x, y, 8.5 * k, R, 0.28, 9)}" fill="#FFFDF7" stroke="#E6DECC" stroke-width=".6"/>` +
      `<circle cx="${f1(x + 0.8 * k)}" cy="${f1(y - 0.5 * k)}" r="${f1(3.4 * k)}" fill="${c}"/>` +
      `<circle cx="${f1(x)}" cy="${f1(y - 1.6 * k)}" r="${f1(k)}" fill="#ffffff" fill-opacity=".55"/>`
    );
  },
  fruit(x, y, k, c, R) {
    let s = '';
    const a0 = R() * 90;
    for (let i = 0; i < 4; i++) {
      const t = ((a0 + i * 90) * Math.PI) / 180;
      const a = x + Math.cos(t) * 4.4 * k;
      const b = y + Math.sin(t) * 4.4 * k;
      s +=
        `<circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(4.3 * k)}" fill="${c}" stroke="${shade(c, -0.24)}" stroke-width=".8"/>` +
        `<circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(2.5 * k)}" fill="${shade(c, 0.2)}"/>` +
        `<circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(0.6 * k)}" fill="${shade(c, -0.4)}"/>`;
    }
    return s;
  },
  cup(x, y, k, c) {
    return (
      `<rect x="${f1(x + 8 * k)}" y="${f1(y - 2.2 * k)}" width="${f1(5.5 * k)}" height="${f1(4.4 * k)}" rx="${f1(2.2 * k)}" fill="#ffffff" stroke="${COLORS.brand}" stroke-width="1.1"/>` +
      `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(10 * k)}" fill="#ffffff" stroke="${COLORS.brand}" stroke-width="1.4"/>` +
      `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(7.8 * k)}" fill="${c}"/>` +
      `<ellipse cx="${f1(x - 2.5 * k)}" cy="${f1(y - 3 * k)}" rx="${f1(2.6 * k)}" ry="${f1(1.1 * k)}" fill="#ffffff" fill-opacity=".35"/>`
    );
  },
  bowl(x, y, k, c) {
    return (
      `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(12 * k)}" fill="#ffffff" stroke="#D5D9E2" stroke-width="1"/>` +
      `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(9.8 * k)}" fill="${c}"/>` +
      `<ellipse cx="${f1(x - 3 * k)}" cy="${f1(y - 4 * k)}" rx="${f1(3.2 * k)}" ry="${f1(1.3 * k)}" fill="#ffffff" fill-opacity=".35"/>`
    );
  },
  pieces(x, y, k, c, R) {
    let s = '';
    const a0 = R() * 120;
    for (let i = 0; i < 3; i++) {
      const t = ((a0 + i * 120) * Math.PI) / 180;
      const cx = x + Math.cos(t) * 5 * k;
      const cy = y + Math.sin(t) * 5 * k;
      const sp = R() * 360;
      let d = '';
      for (let j = 0; j < 3; j++) {
        const u = ((sp + j * 120) * Math.PI) / 180;
        d += (j ? 'L' : 'M') + f1(cx + Math.cos(u) * 6 * k) + ' ' + f1(cy + Math.sin(u) * 6 * k);
      }
      d += 'Z';
      s +=
        `<path d="${d}" fill="${shade(c, -0.22)}" stroke="${shade(c, -0.22)}" stroke-width="${f1(2.6 * k + 0.8)}" stroke-linejoin="round"/>` +
        `<path d="${d}" fill="${c}" stroke="${c}" stroke-width="${f1(2.6 * k)}" stroke-linejoin="round"/>`;
      for (let j = 0; j < 3; j++) {
        const [a, b] = scatter(cx, cy, 2.5 * k, R);
        s += `<circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(0.5 * k)}" fill="${shade(c, 0.3)}"/>`;
      }
    }
    return s;
  },
  chunks(x, y, k, c, R) {
    let s = '';
    for (let i = 0; i < 6; i++) {
      const [a, b] = scatter(x, y, 7 * k, R);
      s += `<rect x="${f1(a - 2.9 * k)}" y="${f1(b - 2.3 * k)}" width="${f1(5.8 * k)}" height="${f1(4.6 * k)}" rx="${f1(1.6 * k)}" fill="${c}" stroke="${shade(c, -0.22)}" stroke-width=".6" ${rot(a, b, R() * 90)}/>`;
    }
    return s;
  },
  salad(x, y, k, _c, R) {
    const cols = ['#D9452B', '#F4EFE6', '#4E9A3E', '#D9452B', '#C9A0C8'];
    let s = '';
    for (let i = 0; i < 18; i++) {
      const [a, b] = scatter(x, y, 8 * k, R);
      const w = 2.4 * k;
      s += `<rect x="${f1(a - w / 2)}" y="${f1(b - w / 2)}" width="${f1(w)}" height="${f1(w)}" rx=".4" fill="${cols[i % cols.length]}" ${rot(a, b, R() * 90)}/>`;
    }
    return s;
  },
  sticks(x, y, k, c, R) {
    let s = '';
    for (let i = 0; i < 10; i++) {
      const [a, b] = scatter(x, y, 6 * k, R);
      s += `<rect x="${f1(a - 1.2 * k)}" y="${f1(b - 5 * k)}" width="${f1(2.4 * k)}" height="${f1(10 * k)}" rx="${f1(k)}" fill="${c}" stroke="${shade(c, -0.2)}" stroke-width=".5" ${rot(a, b, R() * 180)}/>`;
    }
    return s;
  },
  fish(x, y, k, c) {
    let s = `<g ${rot(x, y, -18)}>`;
    s += `<path d="M${f1(x + 11 * k)} ${f1(y)}L${f1(x + 17 * k)} ${f1(y - 5 * k)}L${f1(x + 16 * k)} ${f1(y + 5.5 * k)}Z" fill="${shade(c, -0.12)}" stroke="${shade(c, -0.28)}" stroke-width=".6" stroke-linejoin="round"/>`;
    s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(12.5 * k)}" ry="${f1(6.2 * k)}" fill="${c}" stroke="${shade(c, -0.28)}" stroke-width=".7"/>`;
    for (let i = 0; i < 3; i++) {
      const sx = x - 2 * k + i * 3.6 * k;
      s += `<path d="M${f1(sx)} ${f1(y - 4 * k)}q${f1(1.6 * k)} ${f1(4 * k)} 0 ${f1(8 * k)}" fill="none" stroke="${shade(c, -0.35)}" stroke-width=".8"/>`;
    }
    s += `<circle cx="${f1(x - 8.5 * k)}" cy="${f1(y - 1.5 * k)}" r="${f1(1.4 * k)}" fill="#ffffff"/><circle cx="${f1(x - 8.5 * k)}" cy="${f1(y - 1.5 * k)}" r="${f1(0.7 * k)}" fill="${COLORS.ink}"/>`;
    return s + '</g>';
  },
  cob(x, y, k, c, R) {
    const rx = 14 * k;
    const ry = 5.2 * k;
    let s = `<g ${rot(x, y, -30)}><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${c}" stroke="${shade(c, -0.22)}" stroke-width=".7"/>`;
    for (let dx = -rx + 2.5 * k; dx < rx - 1; dx += 2.6 * k) {
      const h = ry * Math.sqrt(Math.max(0, 1 - (dx / rx) ** 2));
      s += `<line x1="${f1(x + dx)}" y1="${f1(y - h + 0.5)}" x2="${f1(x + dx)}" y2="${f1(y + h - 0.5)}" stroke="${shade(c, -0.2)}" stroke-width=".5"/>`;
    }
    s += `<line x1="${f1(x - rx + 1)}" y1="${f1(y)}" x2="${f1(x + rx - 1)}" y2="${f1(y)}" stroke="${shade(c, -0.2)}" stroke-width=".5"/>`;
    for (let i = 0; i < 6; i++) {
      const a = x + (R() * 2 - 1) * rx * 0.7;
      const b = y + (R() * 2 - 1) * ry * 0.6;
      s += `<path d="${blob(a, b, 1.5 * k, R, 0.6, 6)}" fill="#4A3B2A" fill-opacity=".6"/>`;
    }
    return s + '</g>';
  },
  nuts(x, y, k, c, R) {
    let s = '';
    for (let i = 0; i < 14; i++) {
      const [a, b] = scatter(x, y, 8.5 * k, R);
      s += `<ellipse cx="${f1(a)}" cy="${f1(b)}" rx="${f1(2.3 * k)}" ry="${f1(1.5 * k)}" fill="${c}" stroke="${shade(c, -0.25)}" stroke-width=".5" ${rot(a, b, R() * 180)}/>`;
    }
    return s;
  },
  omena(x, y, k, c, R) {
    let s = `<path d="${blob(x, y, 11 * k, R, 0.2)}" fill="#B9552F"/>`;
    for (let i = 0; i < 18; i++) {
      const [a, b] = scatter(x, y, 8 * k, R);
      s += `<ellipse cx="${f1(a)}" cy="${f1(b)}" rx="${f1(3.2 * k)}" ry="${f1(0.75 * k)}" fill="${c}" stroke="${shade(c, -0.3)}" stroke-width=".25" ${rot(a, b, R() * 180)}/>`;
    }
    return s;
  },
  noodles(x, y, k, c, R) {
    let s = `<path d="${blob(x, y, 12.5 * k, R, 0.16)}" fill="${c}" stroke="${shade(c, -0.14)}" stroke-width=".6"/>`;
    for (let i = 0; i < 12; i++) {
      const [a, b] = scatter(x, y, 7 * k, R);
      const t = R() * Math.PI * 2;
      const L = 6 * k;
      s += `<path d="M${f1(a)} ${f1(b)}q${f1(Math.cos(t + 1) * L)} ${f1(Math.sin(t + 1) * L)} ${f1(Math.cos(t) * L * 1.4)} ${f1(Math.sin(t) * L * 1.4)}" fill="none" stroke="${shade(c, -0.16)}" stroke-width=".8" stroke-linecap="round"/>`;
    }
    return s;
  },
  meat(x, y, k, c, R) {
    let s = '';
    const a0 = R() * 90;
    for (let i = 0; i < 4; i++) {
      const t = ((a0 + i * 90) * Math.PI) / 180;
      const a = x + Math.cos(t) * 5 * k;
      const b = y + Math.sin(t) * 5 * k;
      s += `<path d="${blob(a, b, 4.6 * k, R, 0.35, 7)}" fill="${c}" stroke="${shade(c, -0.3)}" stroke-width=".6"/>`;
      s += `<path d="M${f1(a - 2.5 * k)} ${f1(b - k)}l${f1(5 * k)} ${f1(-1.2 * k)}M${f1(a - 2.5 * k)} ${f1(b + 1.4 * k)}l${f1(5 * k)} ${f1(-1.2 * k)}" stroke="${shade(c, -0.5)}" stroke-width=".9" stroke-linecap="round"/>`;
    }
    return s;
  },
  sausage(x, y, k, c) {
    let s = '';
    for (const dy of [-3.2, 3.2]) {
      const yy = y + dy * k;
      s += `<g ${rot(x, yy, -12)}><rect x="${f1(x - 9 * k)}" y="${f1(yy - 2.3 * k)}" width="${f1(18 * k)}" height="${f1(4.6 * k)}" rx="${f1(2.3 * k)}" fill="${c}" stroke="${shade(c, -0.28)}" stroke-width=".6"/><line x1="${f1(x - 6 * k)}" y1="${f1(yy - 0.6 * k)}" x2="${f1(x + 6 * k)}" y2="${f1(yy - 0.6 * k)}" stroke="${shade(c, 0.3)}" stroke-width=".8" stroke-linecap="round"/></g>`;
    }
    return s;
  },
};

/** Positions for 1 to 4 items: [x, y, scale]. */
const LAYOUT: Record<number, [number, number, number][]> = {
  1: [[50, 50, 2.0]],
  2: [
    [38, 53, 1.45],
    [63, 45, 1.3],
  ],
  3: [
    [37, 41, 1.25],
    [63, 42, 1.2],
    [50, 66, 1.15],
  ],
  4: [
    [36, 38, 1.05],
    [64, 38, 1.05],
    [36, 63, 1.0],
    [64, 63, 1.0],
  ],
};

export function plateSvg(look: PlateItem[], seed: string): string {
  const R = rng(seed);
  const a = R() * Math.PI * 2;
  const cx = 50 + 46 * Math.cos(a);
  const cy = 50 + 46 * Math.sin(a);
  let s = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">';
  s += `<ellipse cx="50" cy="52.5" rx="48" ry="47" fill="${COLORS.ink}" fill-opacity=".07"/>`;
  s += `<circle cx="50" cy="50" r="48" fill="${COLORS.brand}"/>`;
  s += '<circle cx="50" cy="50" r="44.2" fill="#FFFFFF"/>';
  s += `<circle cx="50" cy="50" r="36.5" fill="none" stroke="${COLORS.line}" stroke-width=".8"/>`;
  // The chip: a small patch where the enamel has flaked off the rim.
  s += `<path d="${blob(cx, cy, 2.6, R, 0.6, 7)}" fill="${COLORS.ink}"/><path d="${blob(cx, cy, 1.1, R, 0.5, 6)}" fill="#5A4538"/>`;
  const pos = LAYOUT[look.length] ?? [];
  look.forEach(([t, c], i) => {
    const [x, y, k] = pos[i];
    s += FOOD[t](x, y, k, c, R);
  });
  return s + '</svg>';
}

const cache = new Map<string, string>();

/** Cached plateSvg. The SVG is size-independent; the component sets width and height. */
export function cachedPlateSvg(look: PlateItem[], seed: string): string {
  let s = cache.get(seed);
  if (!s) {
    s = plateSvg(look, seed);
    cache.set(seed, s);
  }
  return s;
}
