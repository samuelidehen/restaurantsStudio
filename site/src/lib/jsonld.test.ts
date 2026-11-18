import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Menu, Restaurant } from '@rdsf/schema';
import { restaurantJsonLd, serializeJsonLd } from './jsonld.ts';

const content = 'content/restaurants/ozias-pizza';
const restaurant = Restaurant.parse(JSON.parse(readFileSync(`${content}/restaurant.json`, 'utf8')));
const menu = Menu.parse(JSON.parse(readFileSync(`${content}/menu.json`, 'utf8')));
const now = new Date('2026-11-18T20:00:00Z');

type Node = Record<string, unknown>;
const ld = restaurantJsonLd(restaurant, menu, { lang: 'fr', cuisines: ['Pizza'], now }) as Node;

describe('restaurantJsonLd (US-6 AC1)', () => {
  it('describes the restaurant with address, geo, phone and hours', () => {
    expect(ld).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'Restaurant',
      name: 'Ozias Pizza',
      telephone: '+14504460909',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Otterburn Park',
        postalCode: 'J3H 4A7',
        addressCountry: 'CA',
      },
      geo: { '@type': 'GeoCoordinates' },
      servesCuisine: ['Pizza'],
    });
    const hours = ld['openingHoursSpecification'] as Node[];
    expect(hours).toHaveLength(7);
    expect(hours[0]).toEqual({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: 'https://schema.org/Monday',
      opens: '11:00',
      closes: '22:00',
    });
  });

  it('lists the active offer', () => {
    expect(ld['makesOffer']).toEqual([
      expect.objectContaining({
        '@type': 'Offer',
        name: '10% de réduction sur votre commande en ligne!',
      }),
    ]);
  });

  it('includes the full menu with priced items as Offers', () => {
    const m = ld['hasMenu'] as Node;
    const sections = m['hasMenuSection'] as Node[];
    expect(m['@type']).toBe('Menu');
    expect(sections).toHaveLength(27);
    const items = sections.flatMap((s) => s['hasMenuItem'] as Node[]);
    expect(items).toHaveLength(170);
    expect(items.find((i) => i['name'] === 'Pizza Nature')).toMatchObject({
      '@type': 'MenuItem',
      offers: { '@type': 'Offer', price: '15.49', priceCurrency: 'CAD' },
    });
    // $0.00 listings have no price rather than a wrong one.
    expect(items.filter((i) => !i['offers'])).toHaveLength(2);
  });

  it('has URLs only when the site has a real domain', () => {
    expect(ld['url']).toBeUndefined();
    const prod = restaurantJsonLd(restaurant, undefined, {
      lang: 'en',
      cuisines: [],
      now,
      homeUrl: 'https://oziaspizza.ca/en/',
    });
    expect(prod).toMatchObject({
      '@id': 'https://oziaspizza.ca/en/#restaurant',
      url: 'https://oziaspizza.ca/en/',
    });
    expect(prod['hasMenu']).toBeUndefined();
  });

  it('serializes safely for inline scripts', () => {
    expect(serializeJsonLd({ a: '</script><b>' })).toBe('{"a":"\\u003c/script>\\u003cb>"}');
  });
});
