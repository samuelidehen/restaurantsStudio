import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { DEMO, SLUG } from './demo.ts';

const open = async (page: Page, itemId: string) => {
  await page.locator(`#item-${itemId}`).getByRole('button').click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();
  return sheet;
};

const storedCart = (page: Page) =>
  page.evaluate((key) => localStorage.getItem(key), `rdsf-cart:${SLUG}`);

const POUTINE = '63343';

test.describe('item sheet (T025)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${DEMO}fr/menu/`);
  });

  test('configures a pizza and adds it to the cart', async ({ page }) => {
    const sheet = await open(page, '127273');
    await expect(sheet.getByRole('heading', { name: 'Pizza Nature' })).toBeVisible();
    await expect(sheet.getByRole('radio', { name: 'Petite' })).toBeChecked();
    await expect(sheet.getByRole('button', { name: /^Ajouter · 15,49 \$$/ })).toBeVisible();

    await sheet.getByRole('radio', { name: /Grande/ }).check();
    await sheet.getByRole('button', { name: 'Ajouter un' }).click();
    await expect(sheet.getByRole('button', { name: /^Ajouter · 42,98 \$$/ })).toBeVisible();
    await sheet.getByLabel('Instructions spéciales').fill('Bien cuite');
    await sheet.getByRole('button', { name: /^Ajouter · / }).click();

    await expect(sheet).toBeHidden();
    await expect(page.getByTestId('cart-toast')).toHaveText('Pizza Nature ajouté au panier');
    const stored = JSON.parse((await storedCart(page)) ?? 'null') as {
      lines: { itemId: string; qty: number; notes?: string; choices: { choiceId: string }[] }[];
    };
    expect(stored.lines).toHaveLength(1);
    expect(stored.lines[0]).toMatchObject({ itemId: '127273', qty: 2, notes: 'Bien cuite' });
    expect(stored.lines[0]?.choices.map((c) => c.choiceId)).toEqual(['large']);
  });

  test('enforces the topping maximum', async ({ page }) => {
    const sheet = await open(page, '127273');
    // Ozias pizzas: 7 assumed extra toppings, at most 5.
    const extras = sheet.locator('fieldset#group-extra-toppings input[type=checkbox]');
    await expect(extras).toHaveCount(7);
    for (let i = 0; i < 5; i++) await extras.nth(i).check();
    await expect(extras.nth(5)).toBeDisabled();
    await expect(sheet.locator('fieldset#group-extra-toppings input:checked')).toHaveCount(5);
  });

  test('adds the same configuration twice as one line', async ({ page }) => {
    for (let i = 0; i < 2; i++) {
      const sheet = await open(page, '127273');
      await sheet.getByRole('button', { name: /^Ajouter · / }).click();
      await expect(sheet).toBeHidden();
    }
    const stored = JSON.parse((await storedCart(page)) ?? 'null') as { lines: { qty: number }[] };
    expect(stored.lines.map((l) => l.qty)).toEqual([2]);
  });

  test('is an accessible modal: Esc closes it and focus returns', async ({ page }) => {
    const trigger = page.locator('#item-127273').getByRole('button', {
      name: 'Ajouter Pizza Nature, à partir de 15,49 $',
    });
    await trigger.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    const results = await new AxeBuilder({ page })
      .include('dialog')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('a simple item opens with no option groups', async ({ page }) => {
    const sheet = await open(page, POUTINE);
    await expect(sheet.locator('fieldset')).toHaveCount(0);
  });
});
