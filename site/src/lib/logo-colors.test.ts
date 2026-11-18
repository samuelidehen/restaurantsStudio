import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { pickBrandColors } from './logo-colors.ts';

/** n pixels of one RGBA colour. */
const px = (rgba: [number, number, number, number], n: number) =>
  Array.from({ length: n }, () => rgba).flat();
const img = (...parts: number[][]) => new Uint8Array(parts.flat());

describe('pickBrandColors (T043)', () => {
  it('takes the dominant colourful hue, ignoring white, black and transparency', () => {
    const pixels = img(
      px([255, 255, 255, 255], 500),
      px([0, 0, 0, 255], 300),
      px([0, 0, 0, 0], 900),
      px([200, 30, 30, 255], 60),
    );
    expect(pickBrandColors(pixels)).toEqual({ primary: '#c81e1e' });
  });

  it('adds an accent from a clearly different hue', () => {
    const pixels = img(
      px([200, 30, 30, 255], 100),
      px([220, 40, 40, 255], 40),
      px([30, 90, 200, 255], 30),
    );
    expect(pickBrandColors(pixels)).toEqual({ primary: '#ce2121', accent: '#1e5ac8' });
  });

  it('a mostly black-and-white logo gives nothing (template defaults)', () => {
    expect(pickBrandColors(img(px([0, 0, 0, 255], 1000), px([200, 30, 30, 255], 10)))).toEqual({});
    expect(pickBrandColors(img(px([120, 120, 120, 255], 100)))).toEqual({});
    expect(pickBrandColors(new Uint8Array())).toEqual({});
  });

  it('finds the red in the Ozias Pizza logo', async () => {
    const { data } = await sharp(readFileSync('content/restaurants/ozias-pizza/assets/logo.png'))
      .resize(64, 64, { fit: 'inside' })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const { primary } = pickBrandColors(data);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(primary?.slice(i, i + 2) ?? '00', 16)) as [
      number,
      number,
      number,
    ];
    expect(r).toBeGreaterThan(150);
    expect(r).toBeGreaterThan(g * 2);
    expect(r).toBeGreaterThan(b * 2);
  });
});
