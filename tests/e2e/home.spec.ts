import { expect, test } from '@playwright/test';
import { DEMO } from './demo.ts';

test.describe('home page (T023)', () => {
  test('has every section of plan §7 in order', async ({ page }) => {
    await page.goto(`${DEMO}fr/`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ozias Pizza');
    const headings = await page.locator('main h2:not(.sr-only)').allTextContents();
    expect(headings).toEqual([
      'Les favoris',
      'Pourquoi commander directement?',
      'Notre menu',
      'Heures et livraison',
      'Vous avez aimé votre repas?',
    ]);
  });

  test('shows the online deal and ADR-010 delivery terms', async ({ page }) => {
    await page.goto(`${DEMO}en/`);
    await expect(page.getByRole('link', { name: '10% OFF on your online order!' })).toBeVisible();
    await expect(page.locator('main')).toContainText(
      '$3.99 delivery within 10 km, free over $35.00.',
    );
    await expect(page.locator('main')).toContainText('We deliver within 10 km of the restaurant.');
  });

  test('best-sellers link to distinct menu items', async ({ page }) => {
    await page.goto(`${DEMO}fr/`);
    const cards = page.locator('section[aria-labelledby="best"] li a');
    const hrefs = await Promise.all((await cards.all()).map((a) => a.getAttribute('href')));
    expect(hrefs.length).toBeGreaterThanOrEqual(4);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs[0]).toBe(`${DEMO}fr/menu/#item-127273`);
  });
});
