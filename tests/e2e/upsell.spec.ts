import { expect, test } from '@playwright/test';
import { DEMO, horizontalOverflow } from './demo.ts';

test('cart suggests add-ons and adds one in a tap (T030)', async ({ page }) => {
  await page.goto(`${DEMO}fr/menu/`);
  await page.locator('#item-127273').getByRole('button').click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Ajouter · / })
    .click();
  await page.goto(`${DEMO}fr/cart/`);

  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

  const upsell = page.getByTestId('upsell');
  await expect(upsell.getByRole('heading')).toHaveText('Complétez votre repas');
  const cards = upsell.locator('li');
  await expect(cards).toHaveCount(4);

  const first = cards.first();
  const name = (await first.locator('p').first().textContent()) ?? '';
  const before = await page.getByTestId('cart-totals-total').textContent();
  await first.getByRole('button').click();

  await expect(page.locator('[data-cart-line]')).toHaveCount(2);
  await expect(page.locator('[data-cart-line]').nth(1)).toContainText(name);
  await expect(page.getByRole('status').filter({ hasText: 'ajouté au panier' })).toHaveText(
    `${name} ajouté au panier`,
  );
  // The added item drops out of the suggestions, which refill to 4.
  await expect(upsell.getByText(name, { exact: true })).toHaveCount(0);
  await expect(cards).toHaveCount(4);
  await expect(page.getByTestId('cart-totals-total')).not.toHaveText(before ?? '');
});
