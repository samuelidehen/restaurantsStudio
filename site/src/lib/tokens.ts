// Design tokens (T040, US-4 AC2): template defaults, then brand.json colours, then a contrast guard
// that nudges any colour failing WCAG AA (4.5:1) for the pairs the UI actually draws.
import type { Brand } from '@rdsf/schema';

type Rgb = [number, number, number];

const toRgb = (hex: string): Rgb => {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.replace(/./g, '$&$&') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb;
};
const toHex = (rgb: Rgb): string =>
  `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

const channel = (v: number): number => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

export const luminance = (hex: string): number => {
  const [r, g, b] = toRgb(hex).map(channel) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Mixes `hex` toward `to` by `amount` (0–1) in sRGB. */
export function mix(hex: string, to: string, amount: number): string {
  const a = toRgb(hex);
  const b = toRgb(to);
  return toHex(a.map((v, i) => v + ((b[i] ?? 0) - v) * amount) as Rgb);
}

export const AA = 4.5;

/**
 * The closest colour to `color` with at least `min` contrast against every one of `against`.
 * Moves toward black when the backgrounds are light, toward white when they're dark.
 */
export function ensureContrast(color: string, against: string[], min = AA): string {
  const passes = (c: string) => against.every((bg) => contrast(c, bg) >= min);
  if (passes(color)) return color.toLowerCase();
  const avg = against.reduce((s, bg) => s + luminance(bg), 0) / against.length;
  const target = avg > 0.18 ? '#000000' : '#ffffff';
  for (let step = 1; step <= 50; step++) {
    const candidate = mix(color, target, step / 50);
    if (passes(candidate)) return candidate;
  }
  return target;
}

export interface Palette {
  primary: string;
  accent: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  open: string;
  bannerBg: string;
  bannerText: string;
}

export type TemplateName = Brand['template'];

/** Token defaults per template (plan §7). Modern and Fresh get their own in T041/T042. */
export const TEMPLATE_DEFAULTS: Record<TemplateName, Palette> = {
  classic: {
    primary: '#b3261e',
    accent: '#f2b705',
    bg: '#fffaf3',
    surface: '#ffffff',
    text: '#1f1a17',
    muted: '#5c534d',
    open: '#1e7b34',
    bannerBg: '#1f1a17',
    bannerText: '#fffaf3',
  },
  modern: {
    primary: '#b3261e',
    accent: '#f2b705',
    bg: '#fffaf3',
    surface: '#ffffff',
    text: '#1f1a17',
    muted: '#5c534d',
    open: '#1e7b34',
    bannerBg: '#1f1a17',
    bannerText: '#fffaf3',
  },
  fresh: {
    primary: '#b3261e',
    accent: '#f2b705',
    bg: '#fffaf3',
    surface: '#ffffff',
    text: '#1f1a17',
    muted: '#5c534d',
    open: '#1e7b34',
    bannerBg: '#1f1a17',
    bannerText: '#fffaf3',
  },
};

/** Text that sits on a primary fill (buttons, chips). */
export const ON_PRIMARY = '#ffffff';

/**
 * Template defaults + brand colours, made AA-safe for every pair the components use:
 * body text on bg/surface; muted text on bg/surface; white on primary; primary as text/links on
 * bg/surface; text on accent (badges, highlights); the open-status green on surface.
 */
export function resolvePalette(brand: Pick<Brand, 'template' | 'colors'>): Palette {
  const colors = Object.fromEntries(
    Object.entries(brand.colors ?? {}).filter(([, v]) => v !== undefined),
  );
  const base: Palette = { ...TEMPLATE_DEFAULTS[brand.template], ...colors };
  const surfaces = [base.bg, base.surface];
  const text = ensureContrast(base.text, surfaces);
  const accent = ensureContrast(base.accent, [text]);
  return {
    ...base,
    text,
    accent,
    primary: ensureContrast(base.primary, [ON_PRIMARY, ...surfaces]),
    muted: ensureContrast(base.muted, surfaces),
    open: ensureContrast(base.open, surfaces),
    bannerText: ensureContrast(base.bannerText, [base.bannerBg]),
  };
}

const VARS: Record<keyof Palette, string> = {
  primary: '--color-primary',
  accent: '--color-accent',
  bg: '--color-bg',
  surface: '--color-surface',
  text: '--color-text',
  muted: '--color-muted',
  open: '--color-open',
  bannerBg: '--color-banner-bg',
  bannerText: '--color-banner-text',
};

/** `:root{…}` overriding global.css; `--color-ink` follows the text colour. */
export function paletteCss(p: Palette): string {
  const decls = (Object.keys(VARS) as (keyof Palette)[]).map((k) => `${VARS[k]}:${p[k]}`);
  return `:root{${[...decls, `--color-ink:${p.text}`].join(';')}}`;
}
