import { expect, test, type Page } from '@playwright/test';
import { DEMO } from './demo.ts';

const addFromMenu = async (
  page: Page,
  itemId: string,
  configure?: (sheet: ReturnType<Page['getByRole']>) => Promise<void>,
) => {
  await page.locator(`#item-${itemId}`).getByRole('button').click();
  const sheet = page.getByRole('dialog');
  await configure?.(sheet);
  await sheet.getByRole('button', { name: /^(Ajouter|Add) · / }).click();
  await expect(sheet).toBeHidden();
};

test.describe('cart (T026)', () => {
  test('empty cart points back to the menu', async ({ page }) => {
    await page.goto(`${DEMO}fr/cart/`);
    await expect(page.getByTestId('cart-empty')).toContainText('Votre panier est vide.');
    await expect(page.getByRole('link', { name: 'Voir le menu' })).toHaveAttribute(
      'href',
      `${DEMO}fr/menu/`,
    );
  });

  test('totals: discount, delivery fee, QC taxes; pickup drops the fee', async ({ page }) => {
    await page.goto(`${DEMO}fr/menu/`);
    // Large Pizza Nature: 15,49 + 6,00 = 21,49 $.
    await addFromMenu(page, '127273', (sheet) =>
      sheet.getByRole('radio', { name: /Grande/ }).check(),
    );

    // The header badge and the phone Order button follow the cart.
    await expect(page.locator('[data-cart-count]')).toHaveText('1');
    const cta = page.getByTestId('mobile-bar').locator('[data-order-cta]');
    await expect(cta).toHaveText('Voir le panier · 1');
    await cta.click();
    await expect(page).toHaveURL(new RegExp(`${DEMO}fr/cart/$`));
    // The cart has its own checkout button, so the phone bar is gone here.
    await expect(page.getByTestId('mobile-bar')).toHaveCount(0);

    const totals = page.getByTestId('cart-totals');
    // T032: 35,00 − 21,49 = 13,51 $ to free delivery.
    await expect(page.getByTestId('free-delivery')).toHaveText(
      'Plus que 13,51 $ pour la livraison gratuite',
    );
    // 21,49 − 10 % (2,15) = 19,34; + 3,99 delivery = 23,33; TPS 1,17; TVQ 2,33 → 26,83 $.
    await expect(totals).toContainText('Sous-total21,49 $');
    await expect(totals).toContainText('Rabais en ligne (10 %)−2,15 $');
    await expect(totals).toContainText('Livraison3,99 $');
    await expect(totals).toContainText('TPS (5 %)1,17 $');
    await expect(totals).toContainText('TVQ (9,975 %)2,33 $');
    await expect(page.getByTestId('cart-totals-total')).toHaveText('26,83 $');

    await page.getByText('Cueillette', { exact: true }).click();
    await expect(totals).not.toContainText('Livraison');
    await expect(page.getByTestId('free-delivery')).toHaveCount(0);
    // 19,34 + TPS 0,97 + TVQ 1,93 = 22,24 $.
    await expect(page.getByTestId('cart-totals-total')).toHaveText('22,24 $');
  });

  test('delivery is free over $35 and quantities update totals', async ({ page }) => {
    await page.goto(`${DEMO}en/menu/`);
    await addFromMenu(page, '127273');
    await page.goto(`${DEMO}en/cart/`);
    const line = page.locator('[data-cart-line="127273"]');
    for (let i = 0; i < 2; i++) await line.getByRole('button', { name: /^Add one/ }).click();
    await expect(line.locator('output')).toHaveText('3');
    await expect(page.getByTestId('cart-totals')).toContainText('DeliveryFree');
    await expect(page.getByTestId('free-delivery')).toHaveText("You've unlocked free delivery!");

    await line.getByRole('button', { name: /^Remove one/ }).click();
    await line.getByRole('button', { name: /^Remove one/ }).click();
    await line.getByRole('button', { name: /^Remove Nature Pizza/ }).click();
    await expect(page.getByTestId('cart-empty')).toBeVisible();
    await expect(page.locator('[data-cart-count]')).toBeHidden();
  });

  test('the cart survives a reload and is shared between languages', async ({ page }) => {
    await page.goto(`${DEMO}fr/menu/`);
    await addFromMenu(page, '127273');
    await page.goto(`${DEMO}en/cart/`);
    await expect(page.locator('[data-cart-line="127273"]')).toContainText('Nature Pizza');
    await page.reload();
    await expect(page.locator('[data-cart-line="127273"]')).toBeVisible();
  });
});
