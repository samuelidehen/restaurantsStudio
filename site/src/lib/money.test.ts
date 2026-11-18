import { describe, expect, it } from 'vitest';
import { computeTaxes } from './tax.ts';
import { formatCents, percentOf } from './money.ts';

const plain = (s: string) => s.replace(/\s/g, ' ');

describe('formatCents (constitution §4.3)', () => {
  it('formats FR and EN Canadian dollars', () => {
    expect(plain(formatCents(1549, 'fr'))).toBe('15,49 $');
    expect(formatCents(1549, 'en')).toBe('$15.49');
    expect(plain(formatCents(123456, 'fr'))).toBe('1 234,56 $');
    expect(formatCents(0, 'en')).toBe('$0.00');
  });

  it('rejects non-integer cents', () => {
    expect(() => formatCents(15.49, 'en')).toThrow(/not integer cents/);
  });

  it('rounds percentages half up to the cent', () => {
    expect(percentOf(1549, 10)).toBe(155);
    expect(percentOf(1000, 9.975)).toBe(100);
  });
});

describe('computeTaxes', () => {
  it('applies QC GST 5% and QST 9.975% on the same base, rounded per line', () => {
    expect(computeTaxes(1549, 'QC').map((l) => [l.id, l.cents])).toEqual([
      ['gst', 77],
      ['qst', 155],
    ]);
    expect(computeTaxes(10000, 'QC').reduce((n, l) => n + l.cents, 0)).toBe(1498);
  });

  it('labels taxes in both languages', () => {
    expect(computeTaxes(100, 'QC').map((l) => l.label)).toEqual([
      { fr: 'TPS', en: 'GST' },
      { fr: 'TVQ', en: 'QST' },
    ]);
  });

  it('never taxes a negative amount and returns nothing for unknown regions', () => {
    expect(computeTaxes(-500, 'QC').map((l) => l.cents)).toEqual([0, 0]);
    expect(computeTaxes(1000, 'XX')).toEqual([]);
  });
});
