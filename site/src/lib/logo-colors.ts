// Brand colours from the logo (T043, US-4 AC2), used only when brand.json sets none. Build-time
// only; brand.json stays manual (ADR-019). The contrast guard (tokens.ts) still runs afterwards.

type Rgb = [number, number, number];

const hex = ([r, g, b]: Rgb): string =>
  `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

function hsl([r, g, b]: Rgb): { h: number; s: number; l: number } {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255];
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h =
    max === rn
      ? 60 * (((gn - bn) / d + 6) % 6)
      : max === gn
        ? 60 * ((bn - rn) / d + 2)
        : 60 * ((rn - gn) / d + 4);
  return { h, s, l };
}

const BINS = 24; // 15° of hue each
const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

/**
 * Picks a primary (the dominant saturated hue) and an accent (the next hue at least 60° away) from
 * RGBA pixels. Transparent, near-white, near-black and grey pixels don't count; a logo that is
 * mostly those (under 3 % colourful pixels) yields nothing, so template defaults apply.
 */
export function pickBrandColors(rgba: Uint8Array | Buffer): { primary?: string; accent?: string } {
  const bins = Array.from({ length: BINS }, () => ({
    weight: 0,
    n: 0,
    sum: [0, 0, 0] as Rgb,
    hue: 0,
  }));
  let opaque = 0;
  let colourful = 0;
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if ((rgba[i + 3] ?? 0) < 128) continue;
    opaque++;
    const px: Rgb = [rgba[i] ?? 0, rgba[i + 1] ?? 0, rgba[i + 2] ?? 0];
    const { h, s, l } = hsl(px);
    if (s < 0.25 || l < 0.12 || l > 0.92) continue;
    colourful++;
    const bin = bins[Math.floor(h / (360 / BINS)) % BINS];
    if (!bin) continue;
    bin.weight += s;
    bin.n++;
    bin.hue += h;
    for (let c = 0; c < 3; c++) bin.sum[c] = (bin.sum[c] ?? 0) + (px[c] ?? 0);
  }
  if (!opaque || colourful / opaque < 0.03) return {};
  const ranked = bins
    .filter((b) => b.n)
    .map((b) => ({
      weight: b.weight,
      hue: b.hue / b.n,
      color: hex(b.sum.map((v) => v / b.n) as Rgb),
      n: b.n,
    }))
    .sort((a, b) => b.weight - a.weight);
  const [first] = ranked;
  if (!first) return {};
  const second = ranked.find((b) => hueGap(b.hue, first.hue) >= 60 && b.n / colourful >= 0.05);
  return { primary: first.color, ...(second ? { accent: second.color } : {}) };
}
