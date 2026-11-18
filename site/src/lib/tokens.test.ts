import { describe, expect, it } from 'vitest';
import {
  AA,
  contrast,
  ensureContrast,
  ON_PRIMARY,
  paletteCss,
  resolvePalette,
  TEMPLATE_DEFAULTS,
} from './tokens.ts';

describe('contrast maths (WCAG 2.2)', () => {
  it('matches known ratios', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
    expect(contrast('#ffffff', '#ffffff')).toBe(1);
  });

  it('nudges a failing colour just enough, toward black on light and white on dark', () => {
    const fixed = ensureContrast('#f2b705', ['#ffffff']);
    expect(contrast(fixed, '#ffffff')).toBeGreaterThanOrEqual(AA);
    expect(contrast(ensureContrast('#f2b705', ['#ffffff'], 4.4), '#ffffff')).toBeLessThan(4.7);
    const onDark = ensureContrast('#333333', ['#111111']);
    expect(contrast(onDark, '#111111')).toBeGreaterThanOrEqual(AA);
    expect(ensureContrast('#B3261E', ['#ffffff'])).toBe('#b3261e');
  });
});

describe('resolvePalette (T040)', () => {
  const pairs = (p: ReturnType<typeof resolvePalette>): [string, string, string][] => [
    ['text/bg', p.text, p.bg],
    ['text/surface', p.text, p.surface],
    ['muted/bg', p.muted, p.bg],
    ['muted/surface', p.muted, p.surface],
    ['white/primary', ON_PRIMARY, p.primary],
    ['link/bg', p.link, p.bg],
    ['link/surface', p.link, p.surface],
    ['on-accent/accent', p.onAccent, p.accent],
    ['text/field', p.text, p.field],
    ['hero/ink', '#fffaf3', p.ink],
    ['open/surface', p.open, p.surface],
    ['banner', p.bannerText, p.bannerBg],
  ];

  it('keeps every template default unchanged (they already pass)', () => {
    for (const template of ['classic', 'modern', 'fresh'] as const)
      expect(resolvePalette({ template })).toEqual(TEMPLATE_DEFAULTS[template]);
  });

  it('dark template: a brand primary fills buttons but links use a lighter tint', () => {
    const p = resolvePalette({ template: 'modern', colors: { primary: '#1d4ed8' } });
    expect(p.primary).toBe('#1d4ed8');
    expect(contrast(p.link, p.bg)).toBeGreaterThanOrEqual(AA);
    expect(p.link).not.toBe(p.primary);
  });

  it('every UI pair passes AA for any brand colours', () => {
    // Deterministic sweep of brand colours, including the worst cases (yellow, white, black).
    const hexes = [
      '#ffff00',
      '#ffffff',
      '#000000',
      '#00ff00',
      '#f2b705',
      '#87ceeb',
      '#ff69b4',
      '#808080',
    ];
    for (let i = 0; i < 60; i++)
      hexes.push(`#${((i * 2654435761) >>> 8).toString(16).padStart(6, '0').slice(0, 6)}`);
    for (const template of ['classic', 'modern', 'fresh'] as const)
      for (const primary of hexes)
        for (const accent of hexes.slice(0, 12)) {
          const p = resolvePalette({ template, colors: { primary, accent } });
          for (const [name, fg, bg] of pairs(p)) {
            expect(
              contrast(fg, bg),
              `${name} with primary ${primary}, accent ${accent}`,
            ).toBeGreaterThanOrEqual(AA);
          }
        }
  });

  it('a yellow brand primary is darkened for white button text', () => {
    const p = resolvePalette({ template: 'classic', colors: { primary: '#ffcc00' } });
    expect(p.primary).not.toBe('#ffcc00');
    expect(contrast('#ffffff', p.primary)).toBeGreaterThanOrEqual(AA);
  });

  it('renders CSS custom properties', () => {
    expect(paletteCss(TEMPLATE_DEFAULTS.classic)).toMatch(
      /^:root:root\{--color-primary:#b3261e;.*--color-on-accent:#1f1a17\}$/,
    );
  });
});
