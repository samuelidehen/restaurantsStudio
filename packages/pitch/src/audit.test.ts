import { Audit } from '@rdsf/schema';
import { describe, expect, it } from 'vitest';
import { analyzeHtml, candidateDomains, mentionsPhone } from './audit.ts';

const page = (body: string, head = '') =>
  `<!doctype html><html lang="en"><head>${head}</head><body>${body}</body></html>`;

describe('analyzeHtml (T051)', () => {
  it('an old brochure site: http, English only, no ordering, no schema, no viewport', () => {
    expect(analyzeHtml(page('<a href="/menu">Menu</a>'), 'http://example.com/')).toEqual({
      https: false,
      french: false,
      ordering: 'none',
      schema: false,
      mobileViewport: false,
    });
  });

  it('finds French by lang, hreflang or a language link', () => {
    const fr = (html: string) => analyzeHtml(html, 'https://example.com/').french;
    expect(fr('<html lang="fr-CA"><body></body></html>')).toBe(true);
    expect(fr(page('', '<link rel="alternate" hreflang="fr" href="/fr/">'))).toBe(true);
    expect(fr(page('<a href="/fr/">FR</a>'))).toBe(true);
    expect(fr(page('<a href="/accueil">Français</a>'))).toBe(true);
    expect(fr(page('<a href="/front">Front</a>'))).toBe(false);
  });

  it('tells direct ordering from a third-party app', () => {
    const ordering = (html: string) => analyzeHtml(html, 'https://example.com/').ordering;
    expect(ordering(page('<a href="https://www.ubereats.com/store/x">Uber</a>'))).toBe(
      'third-party',
    );
    expect(ordering(page('<a href="https://order.restomenu.com/x">Commander</a>'))).toBe(
      'third-party',
    );
    expect(ordering(page('<a href="/commander">Commander en ligne</a>'))).toBe('direct');
    expect(
      ordering(page('<a href="/order">Order</a><a href="https://doordash.com/x">DoorDash</a>')),
    ).toBe('direct');
    expect(ordering(page('<a href="https://other.com/order">Order</a>'))).toBe('none');
  });

  it('finds Restaurant schema in JSON-LD (including @graph) or microdata', () => {
    const schema = (html: string) => analyzeHtml(html, 'https://example.com/').schema;
    const ld = (o: unknown) =>
      page(`<script type="application/ld+json">${JSON.stringify(o)}</script>`);
    expect(schema(ld({ '@type': 'Restaurant' }))).toBe(true);
    expect(schema(ld({ '@graph': [{ '@type': 'WebSite' }, { '@type': ['LocalBusiness'] }] }))).toBe(
      true,
    );
    expect(schema(ld({ '@type': 'WebSite' }))).toBe(false);
    expect(schema(page('<script type="application/ld+json">{broken</script>'))).toBe(false);
    expect(schema(page('<div itemscope itemtype="https://schema.org/Restaurant"></div>'))).toBe(
      true,
    );
  });

  it('reads the mobile viewport', () => {
    expect(
      analyzeHtml(
        page('', '<meta name="viewport" content="width=device-width, initial-scale=1">'),
        'https://example.com/',
      ).mobileViewport,
    ).toBe(true);
  });
});

describe('finding the current site (T051)', () => {
  it('guesses domains from the name, dropping generic words and accents', () => {
    expect(candidateDomains('Ozias Pizza')).toEqual([
      'oziaspizza.com',
      'ozias-pizza.com',
      'oziaspizza.ca',
      'ozias-pizza.ca',
    ]);
    expect(candidateDomains('Restaurant Le Surfin')).toEqual(['surfin.com', 'surfin.ca']);
    expect(candidateDomains('Café Médé & Fils')).toContain('cafemedeetfils.ca');
    expect(candidateDomains('Restaurant')).toEqual([]);
  });

  it('confirms a site by the phone number, however it is written', () => {
    expect(mentionsPhone('<p>Tél. : 450.446.0909</p>', '(450) 446-0909')).toBe(true);
    expect(mentionsPhone('<a href="tel:+14504460909">Appelez</a>', '450-446-0909')).toBe(true);
    expect(mentionsPhone('<p>446 0909</p>', '450 446-0909')).toBe(true);
    expect(mentionsPhone('<p>(514) 555-1234</p>', '450 446-0909')).toBe(false);
    expect(mentionsPhone('<p>Ref 94460909</p>', '450 446-0909')).toBe(false);
  });
});

describe('Audit schema', () => {
  it('accepts a report with no site found', () => {
    const checks = {
      https: true,
      french: true,
      ordering: 'direct',
      schema: true,
      mobileViewport: true,
    };
    expect(
      Audit.safeParse({
        slug: 'ozias-pizza',
        auditedAt: '2026-11-19T02:00:00.000Z',
        current: { url: null, source: 'none' },
        demo: { url: 'https://haven-demos.pages.dev/ozias-pizza-kxaegvhf/fr/', checks },
      }).success,
    ).toBe(true);
  });
});
