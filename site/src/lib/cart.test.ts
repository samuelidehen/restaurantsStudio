import { describe, expect, it } from 'vitest';
import {
  addLine,
  buildLine,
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
    const lines = [buildLine(pizza, defaultSelection(pizza), 1, '')];
    expect(parseStoredCart(serializeCart(lines))).toEqual(lines);
    expect(parseStoredCart(null)).toEqual([]);
    expect(parseStoredCart('{not json')).toEqual([]);
    expect(parseStoredCart('{"v":1,"lines":[{"qty":-3}]}')).toEqual([]);
    expect(parseStoredCart('{"v":0,"lines":[]}')).toEqual([]);
  });
});
