import { describe, expect, it } from 'vitest';
import en from './en.json';
import fr from './fr.json';
import { pageHref, switchLangPath, t } from './i18n';

describe('i18n catalogs (constitution §4.1)', () => {
  it('have exactly the same keys in FR and EN', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort());
  });

  it('use the same placeholders in both languages', () => {
    const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const key of Object.keys(fr) as (keyof typeof fr)[]) {
      expect(placeholders(en[key]), key).toEqual(placeholders(fr[key]));
    }
  });

  it('have no empty strings', () => {
    for (const catalog of [fr, en])
      expect(Object.values(catalog).filter((v) => !v.trim())).toEqual([]);
  });
});

describe('t', () => {
  it('fills placeholders and throws on a missing one', () => {
    expect(t('fr', 'demo.banner', { restaurant: 'Ozias Pizza', studio: 'Haven Studios' })).toBe(
      'Démo conceptuelle préparée pour Ozias Pizza par Haven Studios',
    );
    expect(t('en', 'demo.banner', { restaurant: 'Ozias Pizza', studio: 'Haven Studios' })).toBe(
      'Concept demo prepared for Ozias Pizza by Haven Studios',
    );
    expect(() => t('fr', 'demo.banner', { restaurant: 'X' })).toThrow(/missing \{studio\}/);
  });
});

describe('paths', () => {
  const base = '/ozias-pizza-kxaegvhf/';
  it('switches language and keeps the page', () => {
    expect(switchLangPath(`${base}fr/`, base, 'en')).toBe(`${base}en/`);
    expect(switchLangPath(`${base}fr/menu/`, base, 'en')).toBe(`${base}en/menu/`);
    expect(switchLangPath(`${base}en/checkout/`, base, 'fr')).toBe(`${base}fr/checkout/`);
  });

  it('builds page links with a trailing slash', () => {
    expect(pageHref(base, 'fr')).toBe(`${base}fr/`);
    expect(pageHref(base, 'en', 'menu')).toBe(`${base}en/menu/`);
    expect(pageHref('/', 'fr', '/catering/')).toBe('/fr/catering/');
  });
});

describe('isMessageKey', () => {
  it('accepts catalog keys only', async () => {
    const { isMessageKey } = await import('./i18n.ts');
    expect(isMessageKey('cuisine.pizza')).toBe(true);
    expect(isMessageKey('cuisine.klingon')).toBe(false);
    expect(isMessageKey('toString')).toBe(false);
  });
});

describe('templates', () => {
  it('returns raw strings and throws on unknown keys', async () => {
    const { templates } = await import('./i18n.ts');
    expect(templates('en', 'cart.', ['view', 'link'])).toEqual({
      view: 'View cart · {count}',
      link: 'Cart',
    });
    expect(() => templates('en', 'cart.', ['nope'])).toThrow(/no key "cart.nope"/);
  });
});
