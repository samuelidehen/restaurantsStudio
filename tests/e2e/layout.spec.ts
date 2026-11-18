import { expect, test } from '@playwright/test';
import { DEMO } from './demo.ts';

test.describe('layout (T022)', () => {
  test('sticky mobile bar: Order goes to the menu, Call is a tel: link', async ({ page }) => {
    await page.goto(`${DEMO}fr/`);
    const bar = page.getByTestId('mobile-bar');
    await expect(bar).toBeVisible();
    await expect(bar.getByRole('link', { name: 'Commander' })).toHaveAttribute(
      'href',
      `${DEMO}fr/menu/`,
    );
    await expect(bar.getByRole('link', { name: /Appeler le \(450\) 446-0909/ })).toHaveAttribute(
      'href',
      'tel:+14504460909',
    );
  });

  test('the Order button is visible without scrolling on a 375 px phone (constitution §3.1)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(`${DEMO}fr/`);
    await expect(
      page.getByTestId('mobile-bar').getByRole('link', { name: 'Commander' }),
    ).toBeInViewport();
  });

  test('language switch keeps the page and sets lang', async ({ page }) => {
    await page.goto(`${DEMO}fr/`);
    await page.getByRole('link', { name: 'English' }).click();
    await expect(page).toHaveURL(new RegExp(`${DEMO}en/$`));
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-CA');
    await expect(page.getByRole('link', { name: 'Français' })).toHaveAttribute(
      'href',
      `${DEMO}fr/`,
    );
  });

  test('footer shows name, address, phone and weekly hours', async ({ page }) => {
    await page.goto(`${DEMO}en/`);
    const footer = page.locator('footer');
    await expect(footer).toContainText('315 Chemin Ozias-Leduc');
    await expect(footer).toContainText('Otterburn Park, QC J3H 4A7');
    await expect(footer).toContainText('Friday');
    await expect(footer).toContainText('11 AM – 11 PM');
    await expect(footer).toContainText('Payment accepted: credit card, cash');
  });

  test('open status renders in Montréal time', async ({ page }) => {
    // Wednesday 2026-11-18 15:00 EST.
    await page.clock.setFixedTime(new Date('2026-11-18T20:00:00Z'));
    await page.goto(`${DEMO}fr/`);
    await expect(page.locator('[data-open-status]').first()).toHaveText(/Ouvert · ferme à 22 h/);
    await page.clock.setFixedTime(new Date('2026-11-19T04:30:00Z'));
    await page.goto(`${DEMO}en/`);
    await expect(page.locator('[data-open-status]').first()).toHaveText(
      /Closed · opens tomorrow at 11 AM/,
    );
  });
});
