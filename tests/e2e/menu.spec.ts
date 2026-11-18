import { expect, test } from '@playwright/test';
import { DEMO } from './demo.ts';

test.describe('menu page (T024)', () => {
  test('lists every section and item', async ({ page }) => {
    await page.goto(`${DEMO}fr/menu/`);
    await expect(page.locator('[data-section]')).toHaveCount(27);
    await expect(page.locator('[data-item]')).toHaveCount(170);
    const nature = page.locator('#item-127273');
    await expect(nature).toContainText('Pizza Nature');
    await expect(nature).toContainText('À partir de 15,49 $');
    await expect(
      nature.getByRole('button', { name: 'Ajouter Pizza Nature, à partir de 15,49 $' }),
    ).toBeVisible();
  });

  test('items without a price offer a call instead of add', async ({ page }) => {
    await page.goto(`${DEMO}en/menu/`);
    const drinks = page.locator('#item-63426');
    await expect(drinks).toContainText('Price in store');
    await expect(drinks.getByRole('link', { name: 'Call to order' })).toHaveAttribute(
      'href',
      'tel:+14504460909',
    );
  });

  test('chips jump to a section and scroll-spy marks it current', async ({ page }) => {
    await page.goto(`${DEMO}fr/menu/`);
    const chip = page.locator('[data-chip="poutines-13"]');
    await chip.click();
    await expect(page).toHaveURL(/#poutines-13$/);
    await expect(page.locator('#poutines-13-title')).toBeInViewport();
    await expect(chip).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('[data-chips]')).toBeInViewport();
  });

  test('search ignores accents and case and hides empty sections', async ({ page }) => {
    await page.goto(`${DEMO}fr/menu/`);
    const search = page.getByRole('searchbox', { name: 'Rechercher dans le menu' });
    await search.fill('PATES');
    const visible = page.locator('[data-item]:visible');
    expect(await visible.count()).toBeGreaterThan(0);
    await expect(page.locator('#pasta-21')).toBeVisible();
    await expect(page.locator('#burgers-26')).toBeHidden();
    await expect(page.locator('#menu-search-status')).toHaveText(/\d+ résultat/);

    await search.fill('klingon');
    await expect(page.locator('[data-item]:visible')).toHaveCount(0);
    await expect(page.locator('#menu-search-status')).toHaveText(
      'Aucun plat ne correspond à « klingon ».',
    );

    await search.fill('');
    await expect(page.locator('[data-item]:visible')).toHaveCount(170);
  });

  test('home best-seller links land on the item', async ({ page }) => {
    await page.goto(`${DEMO}fr/menu/#item-127273`);
    await expect(page.locator('#item-127273')).toBeInViewport();
  });
});

test('menu carries schema.org Restaurant + Menu JSON-LD and a local-SEO title (T036)', async ({
  page,
}) => {
  await page.goto(`${DEMO}fr/menu/`);
  await expect(page).toHaveTitle('Menu · Ozias Pizza, Otterburn Park');
  const raw = await page.locator('script[type="application/ld+json"]').textContent();
  const ld = JSON.parse(raw ?? '{}') as { '@type': string; hasMenu: { hasMenuSection: unknown[] } };
  expect(ld['@type']).toBe('Restaurant');
  expect(ld.hasMenu.hasMenuSection.length).toBeGreaterThan(10);
  await page.goto(`${DEMO}en/`);
  await expect(page).toHaveTitle('Pizza delivery in Otterburn Park | Ozias Pizza');
});
