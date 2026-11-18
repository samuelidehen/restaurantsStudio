import { describe, expect, it } from 'vitest';
import {
  addLine,
  buildLine,
  computeTotals,
  defaultSelection,
  lineCents,
  missingGroups,
  parseStoredCart,
  serializeCart,
  setQty,
  toggleChoice,
  type SheetItem,
} from './cart.ts';

const L = (s: string) => ({ fr: s, en: s });
const pizza: SheetItem = {
  id: '127273',
  name: { fr: 'Pizza Nature', en: 'Nature Pizza' },
  priceCents: 1549,
  options: [
    {
      id: 'size',
      name: L('Size'),
      min: 1,
      max: 1,
      choices: [
        { id: 'small', name: L('S'), priceDeltaCents: 0 },
        { id: 'large', name: L('L'), priceDeltaCents: 600 },
      ],
    },
    {
      id: 'extra-toppings',
      name: L('Extras'),
      min: 0,
      max: 2,
      choices: [
        { id: 'bacon', name: L('Bacon'), priceDeltaCents: 200 },
        { id: 'olives', name: L('Olives'), priceDeltaCents: 150 },
        { id: 'onions', name: L('Onions'), priceDeltaCents: 100 },
      ],
    },
  ],
};

describe('selection', () => {
  it('preselects the first choice of required single-choice groups', () => {
    expect(defaultSelection(pizza)).toEqual({ size: ['small'], 'extra-toppings': [] });
  });

  it('swaps single choices, keeps a required one, and enforces max', () => {
    let sel = defaultSelection(pizza);
    sel = toggleChoice(pizza, sel, 'size', 'large');
    expect(sel['size']).toEqual(['large']);
    sel = toggleChoice(pizza, sel, 'size', 'large');
    expect(sel['size']).toEqual(['large']);
    for (const c of ['bacon', 'olives', 'onions'])
      sel = toggleChoice(pizza, sel, 'extra-toppings', c);
    expect(sel['extra-toppings']).toEqual(['bacon', 'olives']);
    sel = toggleChoice(pizza, sel, 'extra-toppings', 'bacon');
    expect(sel['extra-toppings']).toEqual(['olives']);
  });

  it('reports unmet minimums and refuses to build such a line', () => {
    const sel = { size: [], 'extra-toppings': [] };
    expect(missingGroups(pizza, sel)).toEqual(['size']);
    expect(() => buildLine(pizza, sel, 1, '')).toThrow(/missing size/);
  });
});

describe('lines', () => {
  const sel = toggleChoice(
    pizza,
    toggleChoice(pizza, defaultSelection(pizza), 'size', 'large'),
    'extra-toppings',
    'bacon',
  );

  it('prices base + options × quantity in cents', () => {
    expect(lineCents(buildLine(pizza, sel, 2, ''))).toBe((1549 + 600 + 200) * 2);
  });

  it('merges identical lines, keeps different notes apart, caps quantity at 20', () => {
    let lines = addLine([], buildLine(pizza, sel, 2, ''));
    lines = addLine(lines, buildLine(pizza, sel, 1, ''));
    expect(lines).toHaveLength(1);
    expect(lines[0]?.qty).toBe(3);
    lines = addLine(lines, buildLine(pizza, sel, 1, 'Bien cuite'));
    expect(lines).toHaveLength(2);
    lines = addLine(lines, buildLine(pizza, sel, 50, ''));
    expect(lines[0]?.qty).toBe(20);
  });

  it('removes a line when its quantity drops to 0', () => {
    const line = buildLine(pizza, sel, 1, '');
    expect(setQty([line], line.key, 4)[0]?.qty).toBe(4);
    expect(setQty([line], line.key, 0)).toEqual([]);
  });

  it('trims and caps notes', () => {
    expect(buildLine(pizza, sel, 1, '  ').notes).toBeUndefined();
    expect(buildLine(pizza, sel, 1, 'x'.repeat(500)).notes).toHaveLength(140);
  });
});

describe('storage', () => {
  it('round-trips and drops anything malformed', () => {
    const state = {
      lines: [buildLine(pizza, defaultSelection(pizza), 1, '')],
      fulfilment: 'pickup' as const,
    };
    expect(parseStoredCart(serializeCart(state))).toEqual(state);
    expect(parseStoredCart('{"v":1,"lines":[]}')).toEqual({ lines: [], fulfilment: 'delivery' });
    for (const bad of [null, '{not json', '{"v":1,"lines":[{"qty":-3}]}', '{"v":0,"lines":[]}']) {
      expect(parseStoredCart(bad)).toEqual({ lines: [], fulfilment: 'delivery' });
    }
  });
});

describe('computeTotals', () => {
  const line = (cents: number, qty = 1) =>
    buildLine({ ...pizza, options: [], priceCents: cents }, {}, qty, '');
  const base = { deliveryFeeCents: 399, freeDeliveryOverCents: 3500, region: 'QC' } as const;

  it('is all zeros for an empty cart, even for delivery', () => {
    const t = computeTotals({ ...base, lines: [], fulfilment: 'delivery', percentOff: 10 });
    expect(t).toMatchObject({
      subtotalCents: 0,
      deliveryCents: 0,
      tipCents: 0,
      totalCents: 0,
      taxes: [],
    });
  });

  it('pickup: discount, then QC taxes on discounted food', () => {
    const t = computeTotals({ ...base, lines: [line(2000)], fulfilment: 'pickup', percentOff: 10 });
    expect(t.discountCents).toBe(200);
    expect(t.deliveryCents).toBe(0);
    expect(t.taxes.map((x) => x.cents)).toEqual([90, 180]); // 5% and 9.975% of 18.00
    expect(t.totalCents).toBe(1800 + 90 + 180);
  });

  it('delivery under the threshold: fee is charged and taxed', () => {
    const t = computeTotals({ ...base, lines: [line(2000)], fulfilment: 'delivery' });
    expect(t.deliveryCents).toBe(399);
    expect(t.freeDeliveryRemainingCents).toBe(1500);
    expect(t.taxes.map((x) => x.cents)).toEqual([120, 239]); // on 23.99
    expect(t.totalCents).toBe(2399 + 120 + 239);
  });

  it('delivery is free from the threshold on, measured before the discount', () => {
    const t = computeTotals({
      ...base,
      lines: [line(1750, 2)],
      fulfilment: 'delivery',
      percentOff: 10,
    });
    expect(t.subtotalCents).toBe(3500);
    expect(t.deliveryCents).toBe(0);
    expect(t.freeDeliveryRemainingCents).toBe(0);
  });

  it('tips on discounted food, untaxed; fixed tips are never negative', () => {
    const pct = computeTotals({
      ...base,
      lines: [line(2000)],
      fulfilment: 'pickup',
      percentOff: 10,
      tip: { kind: 'percent', percent: 15 },
    });
    expect(pct.tipCents).toBe(270);
    expect(pct.totalCents).toBe(1800 + 90 + 180 + 270);
    const fixed = computeTotals({
      ...base,
      lines: [line(2000)],
      fulfilment: 'pickup',
      tip: { kind: 'amount', cents: -500 },
    });
    expect(fixed.tipCents).toBe(0);
  });
});
