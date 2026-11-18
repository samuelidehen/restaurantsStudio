import { describe, expect, it } from 'vitest';
import {
  Brand,
  DataValidationError,
  Deploy,
  Lead,
  Menu,
  Restaurant,
  parseOrThrow,
  validate,
  type BrandInput,
  type Menu as MenuT,
  type Restaurant as RestaurantT,
} from './index.ts';

const restaurant = (): RestaurantT => ({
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
  hours: [
    { day: 'Fri', opens: '11:00', closes: '23:00' },
    { day: 'Sat', opens: '17:00', closes: '02:00' },
    { day: 'Sun', opens: '11:00', closes: '14:00' },
    { day: 'Sun', opens: '16:00', closes: '22:00' },
  ],
  payment: ['Credit', 'Cash'],
  offers: [
    {
      id: 'online-10',
      title: { fr: '10 % de rabais en ligne', en: '10% off online' },
      percentOff: 10,
    },
  ],
  cuisine: ['Pizza'],
  features: { freeDelivery: true, cash: true, paypal: false },
  sourceUrl: 'https://order.restomenu.com/fr/ozias-pizza/menu',
  type: 'standalone',
  importedAt: '2026-11-18T18:00:00-05:00',
});

const menu = (): MenuT => ({
  slug: 'ozias-pizza',
  fetchedAt: '2026-11-18T23:00:00Z',
  currency: 'CAD',
  sections: [
    {
      id: 'pizza',
      name: { fr: 'Pizza', en: 'Pizza' },
      items: [
        {
          id: '101',
          name: { fr: 'Pizza toute garnie', en: 'All dressed pizza' },
          description: {
            fr: 'Pepperoni, champignons, poivrons',
            en: 'Pepperoni, mushrooms, peppers',
          },
          priceCents: 1549,
          priceIsFrom: true,
          options: [
            {
              id: 'size',
              name: { fr: 'Format', en: 'Size' },
              min: 1,
              max: 1,
              source: 'assumed',
              choices: [
                { id: 's', name: { fr: 'Petite', en: 'Small' }, priceDeltaCents: 0 },
                { id: 'l', name: { fr: 'Grande', en: 'Large' }, priceDeltaCents: 600 },
              ],
            },
          ],
          tags: ['popular'],
          flags: ['assumed-options'],
        },
        {
          id: '102',
          name: { fr: 'Spécial du jour', en: 'Daily special' },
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

const src = { slug: 'ozias-pizza', file: 'menu.json' };

const errorFields = (schema: Parameters<typeof validate>[0], data: unknown): string[] => {
  const result = validate(schema, data, src);
  return result.ok ? [] : result.error.issues.map((i) => i.field);
};

describe('Restaurant', () => {
  it('accepts a valid record, including past-midnight and split-shift hours', () => {
    expect(Restaurant.parse(restaurant())).toEqual(restaurant());
  });

  it('rejects bad times, coordinates, http source URLs and unknown fields', () => {
    const r = restaurant();
    r.hours[0] = { day: 'Fri', opens: '25:00', closes: '23:00' };
    r.geo.lat = 120;
    r.sourceUrl = 'http://order.restomenu.com/fr/ozias-pizza/menu';
    expect(errorFields(Restaurant, { ...r, extra: 1 })).toEqual(
      expect.arrayContaining(['hours.0.opens', 'geo.lat', 'sourceUrl', '']),
    );
  });

  it('accepts real source slugs but not paths or spaces', () => {
    for (const slug of ['ozias-pizza', 'Pizza-St-Michel', 'baran_pizza']) {
      expect(Restaurant.safeParse({ ...restaurant(), slug }).success, slug).toBe(true);
    }
    for (const slug of ['', 'a--b', '../etc', 'pizza st michel', '-pizza']) {
      expect(Restaurant.safeParse({ ...restaurant(), slug }).success, slug).toBe(false);
    }
  });

  it('accepts 24:00 as a closing time only in HH:MM form', () => {
    const r = restaurant();
    r.hours = [{ day: 'Mon', opens: '11:00', closes: '24:00' }];
    expect(Restaurant.safeParse(r).success).toBe(true);
    r.hours = [{ day: 'Mon', opens: '11:00', closes: '9:00' }];
    expect(Restaurant.safeParse(r).success).toBe(false);
  });
});

describe('Menu', () => {
  it('accepts a valid menu', () => {
    expect(Menu.parse(menu())).toEqual(menu());
  });

  it('requires integer, non-negative cents', () => {
    const m = menu();
    m.sections[0]!.items[0]!.priceCents = 15.49;
    expect(errorFields(Menu, m)).toEqual(['sections.0.items.0.priceCents']);
    m.sections[0]!.items[0]!.priceCents = -1;
    expect(errorFields(Menu, m)).toEqual(['sections.0.items.0.priceCents']);
  });

  it("requires 'missing-price' on items without a price (US-2 AC3)", () => {
    const m = menu();
    m.sections[0]!.items[1]!.flags = [];
    expect(errorFields(Menu, m)).toEqual(['sections.0.items.1.flags']);
  });

  it("requires 'assumed-options' when an option group is assumed (US-2 AC4)", () => {
    const m = menu();
    m.sections[0]!.items[0]!.flags = [];
    expect(errorFields(Menu, m)).toEqual(['sections.0.items.0.flags']);
  });

  it('rejects option groups with max < min or min > choices', () => {
    const m = menu();
    const group = m.sections[0]!.items[0]!.options[0]!;
    group.min = 3;
    group.max = 2;
    expect(errorFields(Menu, m)).toEqual([
      'sections.0.items.0.options.0.max',
      'sections.0.items.0.options.0.min',
    ]);
  });

  it('requires both FR and EN text', () => {
    const m = menu();
    m.sections[0]!.items[0]!.name = { fr: 'Pizza', en: '  ' };
    expect(errorFields(Menu, m)).toEqual(['sections.0.items.0.name.en']);
  });

  it('rejects duplicate item ids across sections (FR/EN pairing relies on them)', () => {
    const m = menu();
    m.sections.push({
      id: 'combos',
      name: { fr: 'Combos', en: 'Combos' },
      items: [m.sections[0]!.items[1]!],
    });
    expect(errorFields(Menu, m)).toEqual(['sections.1.items.0.id']);
  });

  it('rejects remote image URLs so assets are never hot-linked (ADR-006)', () => {
    const m = menu();
    m.sections[0]!.imageRef = 'https://cdn.example.com/pizza.jpg';
    expect(errorFields(Menu, m)).toEqual(['sections.0.imageRef']);
    m.sections[0]!.imageRef = 'assets/pizza.avif';
    expect(errorFields(Menu, m)).toEqual([]);
  });
});

describe('Brand', () => {
  it('accepts an empty brand.json and applies defaults', () => {
    expect(Brand.parse({})).toEqual({ template: 'classic', showAppComparison: true });
  });

  it('accepts a full brand.json', () => {
    const input: BrandInput = {
      template: 'modern',
      colors: { primary: '#C8102E' },
      fonts: { heading: 'Fraunces', body: 'Inter' },
      logo: 'assets/logo.png',
      tagline: { fr: 'La pizza du village', en: 'The village pizza' },
      deliveryFeeCents: 0,
      deliveryRadiusKm: 8,
      bestSellers: ['101'],
      showAppComparison: false,
      currentSite: 'https://oziaspizza.example',
    };
    expect(Brand.safeParse(input).success).toBe(true);
  });

  it('fails loudly on typos instead of ignoring them', () => {
    expect(errorFields(Brand, { tempalte: 'modern' })).toEqual(['']);
    expect(errorFields(Brand, { template: 'retro' })).toEqual(['template']);
    expect(errorFields(Brand, { colors: { primary: 'red' } })).toEqual(['colors.primary']);
  });
});

describe('Lead and Deploy', () => {
  it('validates lead status and date', () => {
    expect(
      Lead.safeParse({ slug: 'ozias-pizza', status: 'pitched', lastTouch: '2026-11-20' }).success,
    ).toBe(true);
    expect(
      errorFields(Lead, { slug: 'ozias-pizza', status: 'maybe', lastTouch: '20/11/2026' }),
    ).toEqual(['status', 'lastTouch']);
  });

  it('accepts only 8-char lowercase base32 tokens', () => {
    expect(Deploy.safeParse({ token: 'k3m7q2xa' }).success).toBe(true);
    expect(Deploy.safeParse({ token: 'K3M7Q2XA' }).success).toBe(false);
    expect(Deploy.safeParse({ token: 'k3m7q2x1' }).success).toBe(false);
  });
});

describe('error reporting (constitution §6.2)', () => {
  it('names the slug, file and field', () => {
    const m = menu();
    m.sections[0]!.items[0]!.priceCents = 15.49;
    expect(() => parseOrThrow(Menu, m, src)).toThrow(DataValidationError);
    expect(() => parseOrThrow(Menu, m, src)).toThrow(
      /^ozias-pizza\/menu\.json is invalid:\n {2}- sections\.0\.items\.0\.priceCents: /,
    );
  });

  it('returns the parsed data with defaults on success', () => {
    expect(parseOrThrow(Brand, {}, { slug: 'ozias-pizza', file: 'brand.json' }).template).toBe(
      'classic',
    );
  });
});
