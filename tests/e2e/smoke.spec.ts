import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { DEMO, SLUG } from './demo.ts';

// T062: an order on any restaurant's demo, whatever its menu (the other specs know Ozias' menu).
// `pnpm qa` runs this with demo-safety.spec.ts for every demo.
const restaurant = JSON.parse(
  readFileSync(`content/restaurants/${SLUG}/restaurant.json`, 'utf8'),
) as { hours: { day: string; opens: string; closes: string }[] };
const menu = JSON.parse(readFileSync(`content/restaurants/${SLUG}/menu.json`, 'utf8')) as {
  sections: { items: unknown[] }[];
};

/** An hour into the first opening of the week of 2026-11-16 (EST, UTC−5), so ASAP is offered. */
function openMoment(): Date {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const first = restaurant.hours[0];
  if (!first) return new Date('2026-11-18T20:00:00Z');
  const [h, m] = first.opens.split(':').map(Number) as [number, number];
  return new Date(Date.UTC(2026, 10, 16 + days.indexOf(first.day), h + 1 + 5, m));
}

test('menu shows every item of menu.json', async ({ page }) => {
  await page.goto(`${DEMO}fr/menu/`);
  const expected = menu.sections.reduce((n, s) => n + s.items.length, 0);
  await expect(page.locator('[id^="item-"]')).toHaveCount(expected);
});

test('a pickup order goes from the menu to the confirmation, and nothing leaves the page', async ({
  page,
}) => {
  await page.clock.setFixedTime(openMoment());
  const sent: string[] = [];
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (r.method() !== 'GET' && r.method() !== 'HEAD') sent.push(`${r.method()} ${r.url()}`);
    if (url.protocol.startsWith('http') && url.hostname !== 'localhost') sent.push(r.url());
  });

  await page.goto(`${DEMO}fr/menu/`);
  await page.locator('[id^="item-"] button').first().click();
  const sheet = page.getByRole('dialog');
  // Pick the first choice of every single-choice group (sizes and the like).
  for (const group of await sheet.getByRole('radiogroup').all())
    await group.getByRole('radio').first().check();
  await sheet.getByRole('button', { name: /^Ajouter · / }).click();
  await expect(sheet).toBeHidden();

  await page.goto(`${DEMO}fr/checkout/`);
  await page.getByText('Cueillette', { exact: true }).click();
  await page.getByLabel('Nom', { exact: true }).fill('Client Test');
  await page.getByLabel('Téléphone').fill('514 555-0100');
  await page.getByRole('button', { name: /^Passer la commande · / }).click();

  await expect(page).toHaveURL(new RegExp(`${DEMO}fr/confirmation/$`));
  await expect(page.getByTestId('order-number')).toHaveText(/^Commande n° D-\d{4}$/);
  expect(sent).toEqual([]);
});
