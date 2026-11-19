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

/** OKLCH (perceptual lightness 0–1, chroma, hue in degrees), for refining colours. */
export interface Oklch {
  l: number;
  c: number;
  h: number;
}

const toLinear = (v: number) => channel(v * 255);
const fromLinear = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

export function toOklch(hex: string): Oklch {
  const [r, g, b] = toRgb(hex).map((v) => toLinear(v / 255)) as Rgb;
  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  return { l: L, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}

function oklchToLinear({ l, c, h }: Oklch): Rgb {
  const A = c * Math.cos((h * Math.PI) / 180);
  const B = c * Math.sin((h * Math.PI) / 180);
  const l_ = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m_ = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s_ = (l - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

/** The sRGB colour for an OKLCH value, lowering chroma (keeping lightness and hue) until it fits. */
export function fromOklch(color: Oklch): string {
  let c = color.c;
  let rgb = oklchToLinear({ ...color, c });
  while (rgb.some((v) => v < -1e-4 || v > 1 + 1e-4) && c > 0) {
    c = Math.max(0, c - 0.002);
    rgb = oklchToLinear({ ...color, c });
  }
  return toHex(rgb.map((v) => fromLinear(Math.min(1, Math.max(0, v))) * 255) as Rgb);
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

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
  /** Primary as text: links, errors, focus rings. Same as primary on light templates. */
  link: string;
  /** Input backgrounds. */
  field: string;
  /** Dark band behind light text (hero, toast). */
  ink: string;
  /** Text on accent fills (deal strip). */
  onAccent: string;
}

export type TemplateName = NonNullable<Brand['template']>;

/** Token defaults per template (plan §7, US-4 AC1). Classic: warm, family. Modern Bold: dark, high contrast.
 * Fresh Market: light, airy greens (Greek, Indian, sushi). */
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
    link: '#b3261e',
    field: '#ffffff',
    ink: '#1f1a17',
    onAccent: '#1f1a17',
  },
  modern: {
    primary: '#d62828',
    accent: '#ffb703',
    bg: '#0e0e10',
    surface: '#1a1a1d',
    text: '#f4f4f5',
    muted: '#a1a1aa',
    open: '#4ade80',
    bannerBg: '#f4f4f5',
    bannerText: '#0e0e10',
    link: '#ff7b7b',
    field: '#0e0e10',
    ink: '#000000',
    onAccent: '#0e0e10',
  },
  fresh: {
    primary: '#1f7a4d',
    accent: '#f4a259',
    bg: '#f5faf6',
    surface: '#ffffff',
    text: '#13261b',
    muted: '#4a5d51',
    open: '#1e7b34',
    bannerBg: '#13261b',
    bannerText: '#f5faf6',
    link: '#1f7a4d',
    field: '#ffffff',
    ink: '#13261b',
    onAccent: '#13261b',
  },
};

/** Text that sits on a primary fill (buttons, chips). */
export const ON_PRIMARY = '#ffffff';
/** Light text on the ink band (hero). */
const INK_TEXT = '#fffaf3';

/**
 * Template defaults + brand colours, made AA-safe for every pair the components use:
 * text on bg/surface/fields; muted on bg/surface; white on primary; link on bg/surface;
 * on-accent on accent; the open-status green on bg/surface; light text on the ink band.
 */
export function resolvePalette(brand: {
  template: TemplateName;
  colors?: Partial<Record<keyof Palette, string | undefined>> | undefined;
}): Palette {
  const defaults = TEMPLATE_DEFAULTS[brand.template];
  const colors = Object.fromEntries(
    Object.entries(brand.colors ?? {}).filter(([, v]) => v !== undefined),
  );
  const base: Palette = { ...defaults, ...colors };
  // A brand primary on a light template also serves as the link colour; dark templates keep a
  // lighter link derived from it.
  const dark = luminance(base.bg) < 0.18;
  const linkBase = colors['primary']
    ? dark
      ? mix(base.primary, '#ffffff', 0.35)
      : base.primary
    : defaults.link;
  const surfaces = [base.bg, base.surface];
  const text = ensureContrast(base.text, [...surfaces, base.field]);
  return {
    ...base,
    text,
    accent: ensureContrast(base.accent, [base.onAccent]),
    primary: ensureContrast(base.primary, [ON_PRIMARY]),
    link: ensureContrast(linkBase, surfaces),
    muted: ensureContrast(base.muted, surfaces),
    open: ensureContrast(base.open, surfaces),
    ink: ensureContrast(base.ink, [INK_TEXT]),
    bannerText: ensureContrast(base.bannerText, [base.bannerBg]),
  };
}

/**
 * Logo colours used the way the restaurant's own site would (Gate 5, ADR-027). The logo's hue is
 * kept, but its lightness and chroma are brought into a calm range: no neon, no mud. The neutrals
 * (background, surfaces, text) carry a trace of the brand hue, so the page feels of a piece rather
 * than a stock template with a logo dropped on it. Colours set in brand.json are used as given.
 */
export function brandColors(
  template: TemplateName,
  logo: { primary?: string; accent?: string },
  manual: Partial<Record<keyof Palette, string | undefined>> = {},
): Partial<Palette> {
  const dark = luminance(TEMPLATE_DEFAULTS[template].bg) < 0.18;
  const refine = (hex: string, [lo, hi]: [number, number], [cLo, cHi]: [number, number]) => {
    const { l, c, h } = toOklch(hex);
    return fromOklch({ l: clamp(l, lo, hi), c: clamp(c, cLo, cHi), h });
  };
  const refined: Partial<Palette> = {
    ...(logo.primary && {
      primary: refine(logo.primary, dark ? [0.5, 0.62] : [0.42, 0.55], [0.08, 0.17]),
    }),
    // Accents are fills under dark text (deal strip), so they stay light.
    ...(logo.accent && { accent: refine(logo.accent, [0.78, 0.86], [0.08, 0.15]) }),
  };
  const hueFrom = manual.primary ?? refined.primary;
  const tone = (l: number, c: number) => fromOklch({ l, c, h: hueFrom ? toOklch(hueFrom).h : 0 });
  const neutrals: Partial<Palette> = !hueFrom
    ? {}
    : dark
      ? {
          bg: tone(0.17, 0.01),
          surface: tone(0.215, 0.013),
          field: tone(0.17, 0.01),
          text: tone(0.965, 0.006),
          muted: tone(0.76, 0.018),
          ink: tone(0.12, 0.008),
          bannerBg: tone(0.965, 0.006),
          bannerText: tone(0.17, 0.01),
          onAccent: tone(0.17, 0.01),
        }
      : {
          bg: tone(0.982, 0.01),
          surface: tone(0.998, 0.003),
          field: tone(0.998, 0.003),
          text: tone(0.23, 0.018),
          muted: tone(0.46, 0.022),
          ink: tone(0.23, 0.018),
          bannerBg: tone(0.23, 0.018),
          bannerText: tone(0.982, 0.01),
          onAccent: tone(0.23, 0.018),
        };
  const own = Object.fromEntries(Object.entries(manual).filter(([, v]) => v !== undefined));
  return { ...neutrals, ...refined, ...own };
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
  link: '--color-link',
  field: '--color-field',
  ink: '--color-ink',
  onAccent: '--color-on-accent',
};

/**
 * Custom properties overriding the defaults in global.css. `:root:root` outranks global.css's
 * `:root`, which Astro links after this inline style.
 */
export function paletteCss(p: Palette): string {
  return `:root:root{${(Object.keys(VARS) as (keyof Palette)[]).map((k) => `${VARS[k]}:${p[k]}`).join(';')}}`;
}
