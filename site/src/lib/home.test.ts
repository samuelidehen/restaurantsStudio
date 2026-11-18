import { describe, expect, it } from 'vitest';
import type { Item, Menu, Restaurant } from '@rdsf/schema';
import {
  activeOffers,
  bestSellers,
  checkoutOffer,
  deliveryTerms,
  directionsHref,
  teaserSections,
} from './home.ts';

const item = (id: string, priceCents: number | null): Item =>
  ({
    id,
    name: { fr: id, en: id },
    priceCents,
    priceIsFrom: false,
    options: [],
    tags: [],
    flags: priceCents === null ? ['missing-price'] : [],
  }) as unknown as Item;

const menu = {
  slug: 'x',
  sections: [
    { id: 'drinks', name: { fr: 'B', en: 'D' }, items: [item('d1', null)] },
    { id: 'pizza', name: { fr: 'P', en: 'P' }, items: [item('p1', 1549), item('p2', 1649)] },
    {
      id: 'deals',
      name: { fr: '2 pour 1', en: '2 for 1' },
      items: [item('p1', 2549), item('p3', 2649)],
    },
    { id: 'subs', name: { fr: 'S', en: 'S' }, items: [item('s1', null), item('s2', 999)] },
  ],
} as unknown as Menu;

describe('bestSellers', () => {
  it('takes the first priced item of each section by default, without repeating a name', () => {
    expect(bestSellers(menu, {}).map((f) => f.item.id)).toEqual(['p1', 'p3', 's2']);
    expect(bestSellers(menu, {}, 1).map((f) => f.item.id)).toEqual(['p1']);
  });

  it('follows brand.json order and skips unknown ids', () => {
    expect(
      bestSellers(menu, { bestSellers: ['s2', 'nope', 'p2'] }).map((f) => [f.item.id, f.sectionId]),
    ).toEqual([
      ['s2', 'subs'],
      ['p2', 'pizza'],
    ]);
  });
});

describe('home helpers', () => {
  it('teases only sections with something to order', () => {
    expect(teaserSections(menu).map((s) => s.id)).toEqual(['pizza', 'deals', 'subs']);
  });

  it('uses ADR-010 delivery defaults unless brand.json overrides them', () => {
    expect(deliveryTerms({})).toEqual({ feeCents: 399, freeOverCents: 3500 });
    expect(deliveryTerms({ deliveryFeeCents: 0 })).toEqual({ feeCents: 0, freeOverCents: 3500 });
  });

  it('drops expired offers', () => {
    const r = {
      offers: [
        { id: 'a', title: { fr: 'a', en: 'a' }, validThrough: '2030-03-01T05:00:00-05:00' },
        { id: 'b', title: { fr: 'b', en: 'b' }, validThrough: '2020-01-01T00:00:00Z' },
        { id: 'c', title: { fr: 'c', en: 'c' } },
      ],
    } as unknown as Restaurant;
    expect(activeOffers(r, new Date('2026-11-18T00:00:00Z')).map((o) => o.id)).toEqual(['a', 'c']);
  });

  it('builds an encoded directions link', () => {
    const r = {
      name: 'Ozias Pizza',
      address: {
        street: '315 Chemin Ozias-Leduc',
        city: 'Otterburn Park',
        province: 'QC',
        postal: 'J3H 4A7',
      },
    } as unknown as Restaurant;
    expect(directionsHref(r)).toContain('destination=Ozias%20Pizza%2C%20315%20Chemin');
  });
});

describe('checkoutOffer (T031)', () => {
  it('picks the best active percentage offer', () => {
    const r = {
      offers: [
        { id: 'a', title: { fr: 'a', en: 'a' }, percentOff: 10 },
        {
          id: 'b',
          title: { fr: 'b', en: 'b' },
          percentOff: 15,
          validThrough: '2020-01-01T00:00:00Z',
        },
        { id: 'c', title: { fr: 'c', en: 'c' }, percentOff: 12 },
        { id: 'd', title: { fr: 'Livraison gratuite', en: 'Free delivery' } },
      ],
    } as unknown as Restaurant;
    expect(checkoutOffer(r, new Date('2026-11-18T00:00:00Z'))).toEqual({ id: 'c', percentOff: 12 });
    expect(checkoutOffer({ offers: [] } as unknown as Restaurant, new Date())).toBeUndefined();
  });
});
