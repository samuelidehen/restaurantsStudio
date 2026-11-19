import type { Audit, Studio } from '@rdsf/schema';
import { describe, expect, it } from 'vitest';
import { comparisonRows, onePagerHtml, studioLine } from './onepager.ts';

const all = {
  https: true,
  french: true,
  ordering: 'direct',
  schema: true,
  mobileViewport: true,
} as const;
const demo: Audit['demo'] = {
  url: 'https://haven-demos.pages.dev/ozias-pizza-kxaegvhf/fr/',
  checks: all,
  lighthouse: { performance: 100, accessibility: 100, bestPractices: 100, seo: 100 },
};
const audit = (current: Audit['current']): Audit => ({
  slug: 'ozias-pizza',
  auditedAt: '2026-11-19T02:00:00.000Z',
  current,
  demo,
});
const input = (a: Audit, studio: Studio = { name: 'Haven Studios' }) => ({
  name: 'Ozias <Pizza>',
  city: 'Otterburn Park',
  audit: a,
  phoneShot: 'data:image/jpeg;base64,AA==',
  qrSvg: '<svg></svg>',
  colors: { primary: '#a41e1e', ink: '#251a18', accent: '#f2b705', onAccent: '#251a18' },
  studio,
});

describe('one-pager (T052)', () => {
  it('compares a slow site that orders through an app with the demo', () => {
    const rows = comparisonRows(
      'fr',
      audit({
        url: 'https://oziaspizza.com/',
        source: 'guessed',
        checks: { ...all, ordering: 'third-party', schema: false },
        lighthouse: { performance: 50, accessibility: 88, bestPractices: 96, seo: 100 },
      }),
    );
    expect(
      rows.map(([label, before, after]) => [label, before.text, before.good, after.text]),
    ).toEqual([
      ['Vitesse sur cellulaire', '50/100', false, '100/100'],
      ['Accessibilité', '88/100', false, '100/100'],
      [
        'Commande en ligne sur votre site',
        'Par une application tierce, avec commission',
        false,
        'Oui, sans commission',
      ],
      ['Version française', 'Oui', true, 'Oui'],
      ['Fiche enrichie dans Google', 'Non', false, 'Oui'],
      ['Connexion sécurisée (HTTPS)', 'Oui', true, 'Oui'],
    ]);
  });

  it('no site found: dashes, not invented values', () => {
    const rows = comparisonRows('en', audit({ url: null, source: 'none' }));
    expect(rows.every(([, before]) => before.text === '—' && before.good === undefined)).toBe(true);
  });

  it('a site that could not be checked says so', () => {
    const rows = comparisonRows(
      'en',
      audit({ url: 'https://x.ca/', source: 'brand.json', error: 'unreachable' }),
    );
    expect(rows[0]?.[1].text).toBe('Not checked');
  });

  it('is bilingual, escapes names, and is a draft until the studio contact is complete', () => {
    const html = onePagerHtml(input(audit({ url: null, source: 'none' })));
    expect(html).toContain('lang="fr-CA"');
    expect(html).toContain('lang="en-CA"');
    expect(html).toContain('Ozias &lt;Pizza&gt;');
    expect(html).not.toContain('Ozias <Pizza>');
    expect(html).toContain('BROUILLON');
    const done = onePagerHtml(
      input(audit({ url: null, source: 'none' }), {
        name: 'Haven Studios',
        email: 'bonjour@example.com',
        website: 'https://www.linkedin.com/in/example/',
      }),
    );
    expect(done).not.toContain('class="draft"');
    expect(done).toContain('linkedin.com/in/example');
    expect(studioLine('fr', { name: 'Haven Studios' })).toContain('[à compléter]');
  });

  it('never names a delivery platform', () => {
    const html = onePagerHtml(
      input(
        audit({
          url: 'https://x.ca/',
          source: 'guessed',
          checks: { ...all, ordering: 'third-party' },
        }),
      ),
    );
    expect(html).not.toMatch(/uber|doordash|skip|restomenu/i);
  });
});
