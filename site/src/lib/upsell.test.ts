import { describe, expect, it } from 'vitest';
import type { Item, Menu } from '@rdsf/schema';
import { upsellCandidates } from './upsell.ts';

const item = (id: string, priceCents: number | null, required = false): Item =>
  ({
    id,
    name: { fr: id, en: id },
    priceCents,
    priceIsFrom: false,
    options: required
      ? [{ id: 'size', name: { fr: 'F', en: 'S' }, min: 1, max: 1, source: 'manual', choices: [] }]
      : [],
    tags: [],
    flags: priceCents === null ? ['missing-price'] : [],
  }) as unknown as Item;

const section = (id: string, fr: string, items: Item[]) => ({ id, name: { fr, en: fr }, items });
const menu = {
  sections: [
    section('pizza', 'Pizza', [item('pizza1', 1549, true)]),
    section('combo', 'COMBO PIZZA & FRITES', [item('combo1', 2199)]),
    section('drinks', 'Breuvages', [item('coke', 250), item('free', null), item('water', 200)]),
    section('desserts', 'Desserts', [item('cake', 599)]),
    section('snacks', 'Casse-croûte', [item('fries', 499), item('rings', 599)]),
  ],
} as unknown as Menu;

describe('upsellCandidates (US-5 AC1)', () => {
  it('interleaves drinks, desserts and sides, cheapest first, one-tap items only', () => {
    expect(upsellCandidates(menu, {}).map((i) => i.id)).toEqual([
      'water',
      'cake',
      'fries',
      'coke',
      'rings',
    ]);
  });

  it('never offers combos, unpriced items or items with required options', () => {
    const ids = upsellCandidates(menu, {}).map((i) => i.id);
    for (const id of ['combo1', 'free', 'pizza1']) expect(ids).not.toContain(id);
  });

  it('follows brand.json upsellSections when set', () => {
    expect(upsellCandidates(menu, { upsellSections: ['snacks', 'nope'] }).map((i) => i.id)).toEqual(
      ['fries', 'rings'],
    );
  });

  it('respects the limit and returns plain sheet items', () => {
    const [first] = upsellCandidates(menu, {}, 1);
    expect(first).toEqual({
      id: 'water',
      name: { fr: 'water', en: 'water' },
      priceCents: 200,
      options: [],
    });
  });
});
