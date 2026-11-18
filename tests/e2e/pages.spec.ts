import { expect, test } from '@playwright/test';
import { DEMO } from './demo.ts';

test.describe('about, catering and legal pages (T028)', () => {
  test('about: contact details, hours and actions', async ({ page }) => {
    await page.goto(`${DEMO}fr/about/`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('À propos');
    await expect(page.locator('main')).toContainText(
      'Ozias Pizza sert pizza, cuisine grecque et poutine à Otterburn Park.',
    );
    await expect(
      page.locator('main').getByRole('link', { name: 'Appeler le (450) 446-0909' }),
    ).toHaveAttribute('href', 'tel:+14504460909');
    await expect(page.locator('main')).toContainText('Livraison 3,99 $, gratuite dès 35,00 $.');
  });

  test('catering: how to order and group ideas from the menu', async ({ page }) => {
    await page.goto(`${DEMO}en/catering/`);
    await expect(page.locator('main ol li')).toHaveCount(3);
    const ideas = page.locator('section[aria-labelledby="ideas"] a');
    expect(await ideas.count()).toBeGreaterThan(0);
    await expect(ideas.first()).toHaveAttribute('href', new RegExp(`^${DEMO}en/menu/#`));
  });

  test('privacy covers Law 25 essentials and flags the demo', async ({ page }) => {
    await page.goto(`${DEMO}fr/privacy/`);
    await expect(page.getByTestId('legal-demo-note')).toBeVisible();
    const main = page.locator('main');
    for (const text of [
      'Responsable de la protection des renseignements personnels',
      '(450) 446-0909',
      "Commission d'accès à l'information",
      'retirer ce consentement',
    ]) {
      await expect(main).toContainText(text);
    }
  });

  test('terms mention taxes and allergies', async ({ page }) => {
    await page.goto(`${DEMO}en/terms/`);
    await expect(page.locator('main')).toContainText('GST and QST');
    await expect(page.locator('main')).toContainText('Allergies');
    await expect(page.getByTestId('legal-demo-note')).toContainText('Haven Studios');
  });
});

test('every internal link on every page resolves (FR and EN)', async ({ page, request }) => {
  const pages = [
    '',
    'menu/',
    'cart/',
    'checkout/',
    'confirmation/',
    'about/',
    'catering/',
    'privacy/',
    'terms/',
  ];
  const seen = new Set<string>();
  for (const lang of ['fr', 'en']) {
    for (const p of pages) {
      await page.goto(`${DEMO}${lang}/${p}`);
      const hrefs = await Promise.all(
        (await page.locator('a[href^="/"]').all()).map((a) => a.getAttribute('href')),
      );
      for (const href of hrefs) {
        const path = href?.split('#')[0];
        if (path) seen.add(path);
      }
    }
  }
  const broken: string[] = [];
  for (const path of seen) {
    const status = (await request.get(path)).status();
    if (status !== 200) broken.push(`${path} → ${String(status)}`);
  }
  expect(broken).toEqual([]);
  expect(seen.size).toBeGreaterThanOrEqual(18);
});
