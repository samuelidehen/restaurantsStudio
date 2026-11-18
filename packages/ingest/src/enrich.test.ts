import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Restaurant } from '@rdsf/schema';
import {
  cuisineFromMenu,
  deliveryAreaFromJsonLd,
  enrichRestaurant,
  hoursFromJsonLd,
  offersFromJsonLd,
  readJsonLd,
} from './enrich.ts';
import { parseMenu } from './parse-menu.ts';

const html = (slug: string, lang: 'fr' | 'en') =>
  readFileSync(`tests/fixtures/menus/${slug}.${lang}.html`, 'utf8');
const ld = (slug: string, lang: 'fr' | 'en') => {
  const found = readJsonLd(html(slug, lang));
  if (!found) throw new Error(`no JSON-LD in ${slug}.${lang}`);
  return found;
};
const menuOf = (slug: string) =>
  parseMenu({
    slug,
    frHtml: html(slug, 'fr'),
    enHtml: html(slug, 'en'),
    fetchedAt: '2026-11-18T18:57:22Z',
    currency: 'CAD',
  }).menu;

const restaurant = (): Restaurant => ({
  slug: 'ozias-pizza',
  name: 'Ozias Pizza',
  phone: '(450) 446-0909',
  address: {
    street: '315 Chemin Ozias-Leduc',
    city: 'Otterburn Park',
    province: 'QC',
    postal: 'J3H 4A7',
    country: 'Canada',
  },
  geo: { lat: 45.5450824, lng: -73.1861994 },
  hours: [{ day: 'Mon', opens: '09:00', closes: '10:00' }],
  payment: ['Credit', 'Cash'],
  offers: [],
  cuisine: [],
  features: { freeDelivery: true, cash: true, paypal: false },
  sourceUrl: 'https://order.restomenu.com/en/ozias-pizza/menu',
  type: 'standalone',
  importedAt: '2026-11-18T12:00:00.000Z',
});

describe('JSON-LD extraction on real fixtures', () => {
  it('reads the bilingual 10% offer from ozias-pizza', () => {
    expect(offersFromJsonLd(ld('ozias-pizza', 'fr'), ld('ozias-pizza', 'en'))).toEqual([
      {
        id: 'offer-1',
        title: {
          fr: '10% de réduction sur votre commande en ligne!',
          en: '10% OFF on your online order!',
        },
        description: {
          fr: '10% de réduction sur vos commandes en ligne!',
          en: '10% OFF on your online orders!',
        },
        percentOff: 10,
        validThrough: '2030-03-01T05:00:00-05:00',
      },
    ]);
    expect(offersFromJsonLd(ld('nouveau-delhi', 'fr'), ld('nouveau-delhi', 'en'))).toEqual([]);
  });

  it('reads opening hours', () => {
    const hours = hoursFromJsonLd(ld('ozias-pizza', 'fr'));
    expect(hours).toHaveLength(7);
    expect(hours[0]).toEqual({ day: 'Mon', opens: '11:00', closes: '22:00' });
    expect(hours.find((h) => h.day === 'Fri')).toEqual({
      day: 'Fri',
      opens: '11:00',
      closes: '23:00',
    });
  });

  it('merges 24:00 + 00:00 splits in JSON-LD hours too', () => {
    const spec = (dayOfWeek: string, opens: string, closes: string) => ({
      dayOfWeek,
      opens,
      closes,
    });
    expect(
      hoursFromJsonLd({
        openingHoursSpecification: [
          spec('Thursday', '11:00', '24:00'),
          spec('Friday', '00:00', '01:00'),
        ],
      }),
    ).toEqual([{ day: 'Thu', opens: '11:00', closes: '01:00' }]);
  });

  it('reads circle and polygon delivery areas, including the "3 km km" typo', () => {
    expect(deliveryAreaFromJsonLd(ld('ozias-pizza', 'fr'))).toEqual({
      kind: 'circle',
      radiusKm: 10,
    });
    expect(deliveryAreaFromJsonLd(ld('nouveau-delhi', 'fr'))).toEqual({
      kind: 'circle',
      radiusKm: 3,
    });
    const yama = deliveryAreaFromJsonLd(ld('yama-sushi', 'fr'));
    expect(yama?.kind).toBe('polygon');
    expect(yama?.kind === 'polygon' ? yama.points : []).toHaveLength(12);
    expect(deliveryAreaFromJsonLd({ serviceArea: { polygon: 'not json' } })).toBeUndefined();
  });

  it('infers cuisine from the menu (servesCuisine is always "mixed")', () => {
    expect(cuisineFromMenu(menuOf('ozias-pizza'))[0]).toBe('pizza');
    expect(cuisineFromMenu(menuOf('nouveau-delhi'))[0]).toBe('indian');
    expect(cuisineFromMenu(menuOf('yama-sushi'))[0]).toBe('sushi');
  });

  it('skips broken or missing JSON-LD', () => {
    expect(readJsonLd('<script type="application/ld+json">{oops</script>')).toBeUndefined();
    expect(readJsonLd('<html></html>')).toBeUndefined();
  });
});

describe('enrichRestaurant', () => {
  const input = (r: Restaurant) => ({
    restaurant: r,
    frHtml: html('ozias-pizza', 'fr'),
    enHtml: html('ozias-pizza', 'en'),
    menu: menuOf('ozias-pizza'),
    now: '2026-11-18T20:00:00.000Z',
  });

  it('fills offers, cuisine, hours and delivery area, and stamps enrichedAt', () => {
    const r = enrichRestaurant(input(restaurant()));
    expect(r.offers[0]?.percentOff).toBe(10);
    expect(r.cuisine[0]).toBe('pizza');
    expect(r.hours).toHaveLength(7);
    expect(r.deliveryArea).toEqual({ kind: 'circle', radiusKm: 10 });
    expect(r.enrichedAt).toBe('2026-11-18T20:00:00.000Z');
    expect(r.phone).toBe('(450) 446-0909');
  });

  it('is idempotent: a second run keeps the first enrichedAt', () => {
    const first = enrichRestaurant(input(restaurant()));
    const second = enrichRestaurant({ ...input(first), now: '2026-11-19T09:00:00.000Z' });
    expect(second.enrichedAt).toBe(first.enrichedAt);
    expect(second).toEqual(first);
  });

  it('keeps the CSV hours when the page has no JSON-LD', () => {
    const r = enrichRestaurant({
      ...input(restaurant()),
      frHtml: '<html></html>',
      enHtml: '<html></html>',
    });
    expect(r.hours).toEqual(restaurant().hours);
    expect(r.offers).toEqual([]);
    expect(r.deliveryArea).toBeUndefined();
  });
});
