import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Menu, type Item, type Menu as MenuT } from '@rdsf/schema';
import { isPizzaSection } from './assumed-options.ts';
import { NoMenuError, parseMenu, type ParsedMenu } from './parse-menu.ts';
import { parsePriceCents } from './price.ts';
import { formatReview } from './review.ts';

const fixture = (slug: string, lang: 'fr' | 'en') =>
  readFileSync(`tests/fixtures/menus/${slug}.${lang}.html`, 'utf8');

const parseFixture = (slug: string): ParsedMenu =>
  parseMenu({
    slug,
    frHtml: fixture(slug, 'fr'),
    enHtml: fixture(slug, 'en'),
    fetchedAt: '2026-11-18T18:57:22Z',
    currency: 'CAD',
  });

const allItems = (menu: MenuT): Item[] => menu.sections.flatMap((s) => s.items);
const item = (menu: MenuT, id: string): Item => {
  const found = allItems(menu).find((i) => i.id === id);
  if (!found) throw new Error(`no item ${id}`);
  return found;
};

describe('parsePriceCents', () => {
  it.each([
    ['$15.49', 1549],
    ['15,49 $', 1549],
    ['$1,234.56', 123456],
    ['1 234,56 $', 123456],
    ['$7', 700],
    ['$0.00', 0],
    ['Prix variable', null],
    ['', null],
  ])('%s → %s', (input, cents) => {
    expect(parsePriceCents(input)).toBe(cents);
  });
});

describe('isPizzaSection', () => {
  it('sizes single pizzas but not combos or 2-for-1 deals', () => {
    expect(isPizzaSection('Pizza', 'Pizza')).toBe(true);
    expect(isPizzaSection('PIZZA combinaisons', 'PIZZA combinations')).toBe(true);
    expect(isPizzaSection('PIZZAS 2 POUR 1 PRIX', 'PIZZAS 2 FOR 1 PRICE')).toBe(false);
    expect(isPizzaSection('COMBO PIZZA & FRITES', 'COMBO PIZZA & FRIES')).toBe(false);
    expect(isPizzaSection('Pizza sushi', 'Sushi Pizza')).toBe(false);
    expect(isPizzaSection('Biryani', 'Biryani')).toBe(false);
  });
});

describe('parseMenu on real fixtures (T011)', () => {
  const ozias = parseFixture('ozias-pizza');
  const delhi = parseFixture('nouveau-delhi');
  const yama = parseFixture('yama-sushi');

  it('produces schema-valid menus with every item', () => {
    for (const { menu } of [ozias, delhi, yama]) expect(Menu.safeParse(menu).success).toBe(true);
    expect(allItems(ozias.menu)).toHaveLength(170);
    expect(ozias.menu.sections).toHaveLength(27);
    expect(allItems(delhi.menu)).toHaveLength(124);
    expect(allItems(yama.menu)).toHaveLength(133);
  });

  it('parses ozias-pizza prices to cents and pairs FR/EN text', () => {
    const nature = item(ozias.menu, '127273');
    expect(nature.name).toEqual({ fr: 'Pizza Nature', en: expect.any(String) as string });
    expect(nature.description?.fr).toBe('Sauce et fromage');
    expect(nature.priceCents).toBe(1549);
    const first = ozias.menu.sections[0];
    expect(first?.id).toBe('pizza-1');
    expect(first?.description).toEqual({
      fr: 'Prix pour seule pizza',
      en: expect.any(String) as string,
    });
  });

  it('has at least some items whose FR and EN names differ (real pairing, not a copy)', () => {
    const differing = [ozias, delhi, yama].flatMap(({ menu }) =>
      allItems(menu).filter((i) => i.name.fr !== i.name.en),
    );
    expect(differing.length).toBeGreaterThan(10);
  });

  it('decodes entities and keeps special characters in section names', () => {
    expect(yama.menu.sections.map((s) => s.name.fr)).toContain('Entrées & Soupes');
    expect(yama.menu.sections.some((s) => s.name.fr.includes('•'))).toBe(true);
  });

  it('flags $0.00 items as missing a price and lists them for review', () => {
    const drinks = item(ozias.menu, '63426');
    expect(drinks.priceCents).toBeNull();
    expect(drinks.flags).toContain('missing-price');
    expect(ozias.review.map((r) => r.itemId)).toEqual(expect.arrayContaining(['63426', '88834']));
  });

  it('seeds assumed sizes/toppings only for single-pizza sections', () => {
    expect(nature(ozias.menu).options.map((g) => g.id)).toEqual(['size', 'extra-toppings']);
    expect(nature(ozias.menu).priceIsFrom).toBe(true);
    expect(nature(ozias.menu).flags).toContain('assumed-options');
    const twoForOne = ozias.menu.sections.find((s) => s.id.startsWith('pizzas-2-for-1'));
    expect(twoForOne?.items.every((i) => i.options.length === 0)).toBe(true);
    expect(allItems(delhi.menu).some((i) => i.options.length > 0)).toBe(false);
    expect(allItems(yama.menu).some((i) => i.options.length > 0)).toBe(false);
  });

  it('writes a review report with counts and the items to check', () => {
    const md = formatReview(ozias.menu, ozias.review);
    expect(md).toContain('# Menu review: ozias-pizza');
    expect(md).toContain('Items: 170');
    expect(md).toContain('`63426` **Breuvages (355ml)**: listed at $0.00');
    expect(md).toContain('## Assumed pizza options');
  });
});

function nature(menu: MenuT): Item {
  return item(menu, '127273');
}

describe('parseMenu pairing edge cases', () => {
  const page = (items: string) => `<div id="main_menu"><div class="anchor" id="pizza-1">
    <div class="section-container"><div class="section-wrap"><h3>Pizza</h3><p></p></div></div>
    <div class="row">${items}</div></div></div>`;
  const it_ = (id: string, name: string, desc: string, price: string) =>
    `<div class="col-md-4 menu-item" data-section="1" data-item="${id}"><dl><dt>${name}</dt><dd>${desc}</dd><dt>${price}</dt></dl></div>`;

  it('falls back to the other language and flags needs-review', () => {
    const { menu, review } = parseMenu({
      slug: 'test',
      frHtml: page(
        it_('1', 'Toute garnie', 'Pepperoni', '$15.49') + it_('2', 'Végé', '', '$14.00'),
      ),
      enHtml: page(it_('1', 'All dressed', '', '$15.49')),
      fetchedAt: '2026-11-18T00:00:00Z',
      currency: 'CAD',
    });
    const [dressed, vege] = menu.sections[0]?.items ?? [];
    expect(dressed?.description).toEqual({ fr: 'Pepperoni', en: 'Pepperoni' });
    expect(dressed?.flags).toContain('needs-review');
    expect(vege?.name).toEqual({ fr: 'Végé', en: 'Végé' });
    expect(review).toContainEqual(
      expect.objectContaining({ itemId: '2', note: 'missing on the English page; French used' }),
    );
  });

  it('reports a page with no items as NoMenuError, naming the slug', () => {
    const unavailable = '<html><p>This place is currently not accepting online orders</p></html>';
    expect(() =>
      parseMenu({
        slug: 'gone',
        frHtml: unavailable,
        enHtml: unavailable,
        fetchedAt: '2026-11-18T00:00:00Z',
        currency: 'CAD',
      }),
    ).toThrow(new NoMenuError('gone', true));
  });

  it('fails loudly, naming the slug, when sections exist but are unnamed', () => {
    const unnamed = page(it_('1', 'Toute garnie', '', '$15.49')).replace(
      '<h3>Pizza</h3>',
      '<h3></h3>',
    );
    expect(() =>
      parseMenu({
        slug: 'empty',
        frHtml: unnamed,
        enHtml: unnamed,
        fetchedAt: '2026-11-18T00:00:00Z',
        currency: 'CAD',
      }),
    ).toThrow(/^empty\/menu\.json is invalid/);
  });
});
