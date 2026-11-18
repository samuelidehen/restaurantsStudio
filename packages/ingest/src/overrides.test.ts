import { describe, expect, it } from 'vitest';
import { MenuOverrides, type Menu, type OptionGroup } from '@rdsf/schema';
import { assumedPizzaOptions } from './assumed-options.ts';
import { applyOverrides, unresolvedNotes } from './overrides.ts';

const realSizes: OptionGroup[] = [
  {
    id: 'size',
    name: { fr: 'Format', en: 'Size' },
    min: 1,
    max: 1,
    source: 'manual',
    choices: [
      { id: '10', name: { fr: '10 po', en: '10"' }, priceDeltaCents: 0 },
      { id: '14', name: { fr: '14 po', en: '14"' }, priceDeltaCents: 550 },
    ],
  },
];

const menu = (): Menu => ({
  slug: 'ozias-pizza',
  fetchedAt: '2026-11-18T00:00:00Z',
  currency: 'CAD',
  sections: [
    {
      id: 'pizza-1',
      name: { fr: 'Pizza', en: 'Pizza' },
      items: [
        {
          id: '1',
          name: { fr: 'Nature', en: 'Nature' },
          priceCents: 1549,
          priceIsFrom: true,
          options: assumedPizzaOptions(),
          tags: [],
          flags: ['assumed-options'],
        },
        {
          id: '2',
          name: { fr: 'Végé', en: 'Végé' },
          priceCents: 1649,
          priceIsFrom: true,
          options: assumedPizzaOptions(),
          tags: [],
          flags: ['assumed-options', 'needs-review'],
        },
      ],
    },
    {
      id: 'drinks-2',
      name: { fr: 'Breuvages', en: 'Drinks' },
      items: [
        {
          id: '3',
          name: { fr: 'Breuvages', en: 'Drinks' },
          priceCents: null,
          priceIsFrom: false,
          options: [],
          tags: [],
          flags: ['missing-price'],
        },
      ],
    },
  ],
});

describe('applyOverrides (ADR-022)', () => {
  it("replaces a section's assumed options with the real ones and clears the flag", () => {
    const { menu: m } = applyOverrides(menu(), { sections: { 'pizza-1': { options: realSizes } } });
    for (const item of m.sections[0]?.items ?? []) {
      expect(item.options).toEqual(realSizes);
      expect(item.flags).not.toContain('assumed-options');
    }
  });

  it('fixes an item price, text and tags, clearing derived flags', () => {
    const { menu: m } = applyOverrides(menu(), {
      items: {
        '3': { priceCents: 250 },
        '2': { name: { fr: 'Végétarienne', en: 'Veggie' }, tags: ['vegetarian', 'popular'] },
      },
    });
    const drinks = m.sections[1]?.items[0];
    expect(drinks?.priceCents).toBe(250);
    expect(drinks?.flags).not.toContain('missing-price');
    const vege = m.sections[0]?.items[1];
    expect(vege?.name.en).toBe('Veggie');
    expect(vege?.tags).toEqual(['vegetarian', 'popular']);
    expect(vege?.flags).toEqual(['assumed-options']);
  });

  it('lets an item override win over its section and hides items and sections', () => {
    const { menu: m, notes } = applyOverrides(menu(), {
      sections: { 'pizza-1': { options: realSizes }, 'drinks-2': { hidden: true } },
      items: { '2': { hidden: true }, '1': { options: [] } },
    });
    expect(m.sections.map((s) => s.id)).toEqual(['pizza-1']);
    expect(m.sections[0]?.items.map((i) => i.id)).toEqual(['1']);
    expect(m.sections[0]?.items[0]?.options).toEqual([]);
    expect(m.sections[0]?.items[0]?.priceIsFrom).toBe(false);
    expect(notes).toContainEqual(expect.objectContaining({ note: '3 override(s) applied' }));
  });

  it('reports overrides for unknown ids instead of failing', () => {
    const { notes } = applyOverrides(menu(), {
      items: { '999': { hidden: true } },
      sections: { gone: { hidden: true } },
    });
    expect(notes.map((n) => n.note)).toEqual([
      'override for an unknown section; ignored',
      'override for an unknown item; ignored',
    ]);
  });

  it('drops parser notes for overridden items', () => {
    const notes = [
      { itemId: '3', name: 'Breuvages', note: 'listed at $0.00' },
      { itemId: '4', name: 'Other', note: 'no readable price' },
      { sectionId: 'x', name: 'X', note: 'section has no items' },
    ];
    expect(
      unresolvedNotes(notes, { items: { '3': { priceCents: 250 } } }).map((n) => n.name),
    ).toEqual(['Other', 'X']);
  });

  it('rejects a typo in the overrides file', () => {
    expect(MenuOverrides.safeParse({ items: { '1': { prise: 100 } } }).success).toBe(false);
  });

  it('leaves the menu unchanged with empty overrides', () => {
    expect(applyOverrides(menu(), {}).menu).toEqual(menu());
  });
});
