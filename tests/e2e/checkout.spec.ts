import { expect, test, type Page } from '@playwright/test';
import { DEMO } from './demo.ts';

// Wednesday 2026-11-18, 15:00 in Montréal: Ozias is open 11 h – 22 h.
const OPEN = new Date('2026-11-18T20:00:00Z');
// Same day, 23:30: closed until tomorrow 11 h.
const CLOSED = new Date('2026-11-19T04:30:00Z');

async function fillCart(page: Page, lang: 'fr' | 'en' = 'fr') {
  await page.goto(`${DEMO}${lang}/menu/`);
  await page.locator('#item-127273').getByRole('button').click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^(Ajouter|Add) · / })
    .click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

/** Fails the test on any request that could carry form data (constitution §2.1). */
function forbidPosts(page: Page): string[] {
  const posts: string[] = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET' && r.method() !== 'HEAD') posts.push(`${r.method()} ${r.url()}`);
  });
  return posts;
}

test.describe('checkout (T027)', () => {
  test('empty cart shows the empty state', async ({ page }) => {
    await page.goto(`${DEMO}fr/checkout/`);
    await expect(page.getByTestId('checkout-empty')).toBeVisible();
  });

  test('delivery in the zone, ASAP, demo submit → confirmation', async ({ page }) => {
    await page.clock.setFixedTime(OPEN);
    const posts = forbidPosts(page);
    await fillCart(page);
    await page.goto(`${DEMO}fr/checkout/`);

    await page.getByLabel('Adresse', { exact: true }).fill('315 Chemin Ozias-Leduc');
    await page.getByLabel('Code postal').fill('j3h 4a7');
    await expect(page.getByTestId('zone-status')).toHaveText(
      '✓ Bonne nouvelle : nous livrons au J3H.',
    );
    await expect(page.getByLabel('Heure de Livraison')).toHaveValue('asap');
    await page.getByLabel('Nom').fill('Marie Tremblay');
    await page.getByLabel('Téléphone').fill('450 446-0909');

    // 15,49 − 1,55 + 3,99 delivery = 17,93; TPS 0,90; TVQ 1,79; tip 15 % of 13,94 = 2,09 → 22,71 $.
    await expect(page.getByTestId('checkout-totals-total')).toHaveText('22,71 $');
    await page.getByRole('button', { name: 'Passer la commande · 22,71 $' }).click();

    await expect(page).toHaveURL(new RegExp(`${DEMO}fr/confirmation/$`));
    await expect(page.getByTestId('order-number')).toHaveText(/^Commande n° D-\d{4}$/);
    await expect(page.getByTestId('confirmation')).toContainText('Livraison dès que possible.');
    await expect(page.getByTestId('confirmation-total')).toHaveText('22,71 $');
    await expect(page.getByTestId('confirmation-demo-note')).toBeVisible();
    // The cart is emptied after the order.
    await expect(page.locator('[data-cart-count]')).toBeHidden();
    expect(posts).toEqual([]);
  });

  test('out of the zone: explains and offers pickup', async ({ page }) => {
    await page.clock.setFixedTime(OPEN);
    await fillCart(page, 'en');
    await page.goto(`${DEMO}en/checkout/`);
    await page.getByLabel('Postal code').fill('H2X 1Y4');
    await expect(page.getByTestId('zone-status')).toContainText('H2X is outside our delivery area');
    await page.getByRole('button', { name: 'Switch to pickup' }).click();
    await expect(page.getByLabel('Postal code')).toHaveCount(0);
    await expect(page.getByLabel('Pickup time')).toHaveValue('asap');
  });

  test('shows field errors and focuses the summary', async ({ page }) => {
    await page.clock.setFixedTime(OPEN);
    const posts = forbidPosts(page);
    await fillCart(page, 'en');
    await page.goto(`${DEMO}en/checkout/`);
    await page.getByLabel('Phone').fill('123');
    await page.getByRole('button', { name: /^Place order/ }).click();
    await expect(page.getByRole('alert')).toHaveText('Please check the highlighted fields (4).');
    await expect(page.getByRole('alert')).toBeFocused();
    await expect(page.getByLabel('Street address')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#co-phone-error')).toHaveText(
      'Enter a 10-digit number, e.g. 450 446-0909.',
    );
    await expect(page).toHaveURL(/\/checkout\/$/);
    expect(posts).toEqual([]);
  });

  test('closed now: no ASAP, slots start tomorrow', async ({ page }) => {
    await page.clock.setFixedTime(CLOSED);
    await fillCart(page);
    await page.goto(`${DEMO}fr/checkout/`);
    await page.getByText('Cueillette', { exact: true }).click();
    await expect(page.getByTestId('closed-now')).toBeVisible();
    const select = page.getByLabel('Heure de Cueillette');
    await expect(select).toHaveValue('');
    await expect(select.locator('option[value="asap"]')).toHaveCount(0);
    await expect(select.locator('option').nth(1)).toHaveText('Demain · 11 h 30');
  });

  test('confirmation without an order', async ({ page }) => {
    await page.goto(`${DEMO}en/confirmation/`);
    await expect(page.getByTestId('confirmation-none')).toContainText(
      'No recent order on this device.',
    );
  });
});
