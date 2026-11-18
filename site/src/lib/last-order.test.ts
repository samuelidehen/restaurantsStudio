import { describe, expect, it } from 'vitest';
import { buildLine, type SheetItem } from './cart.ts';
import { parseLastOrder, refreshLines, serializeLastOrder } from './last-order.ts';

const L = (s: string) => ({ fr: s, en: s });
const pizza = (price = 1549, large = 600): SheetItem => ({
  id: 'p',
  name: L('Pizza'),
  priceCents: price,
  options: [
    {
      id: 'size',
      name: L('Size'),
      min: 1,
      max: 1,
      choices: [
        { id: 'small', name: L('S'), priceDeltaCents: 0 },
        { id: 'large', name: L('L'), priceDeltaCents: large },
      ],
    },
  ],
});
const fries: SheetItem = { id: 'f', name: L('Fries'), priceCents: 499, options: [] };
const saved = [
  buildLine(pizza(), { size: ['large'] }, 2, 'Bien cuite'),
  buildLine(fries, {}, 1, ''),
];

describe('last order (T033)', () => {
  it('round-trips and rejects junk or empty orders', () => {
    const raw = serializeLastOrder(saved, new Date('2026-11-18T20:00:00Z'));
    expect(parseLastOrder(raw)?.lines).toEqual(saved);
    expect(parseLastOrder(serializeLastOrder([], new Date()))).toBeUndefined();
    for (const bad of [null, '{', '{"v":1,"savedAt":"x","lines":[{"qty":0}]}'])
      expect(parseLastOrder(bad)).toBeUndefined();
  });

  it('reprices lines from the current menu', () => {
    const [p] = refreshLines(saved, { p: pizza(1649, 700), f: fries });
    expect(p).toMatchObject({ baseCents: 1649, qty: 2, notes: 'Bien cuite' });
    expect(p?.choices.map((c) => c.priceDeltaCents)).toEqual([700]);
  });

  it('drops items or choices that no longer exist', () => {
    expect(refreshLines(saved, { f: fries }).map((l) => l.itemId)).toEqual(['f']);
    const noLarge: SheetItem = {
      ...pizza(),
      options: [{ ...pizza().options[0]!, choices: [pizza().options[0]!.choices[0]!] }],
    };
    expect(refreshLines(saved, { p: noLarge, f: fries }).map((l) => l.itemId)).toEqual(['f']);
  });
});
