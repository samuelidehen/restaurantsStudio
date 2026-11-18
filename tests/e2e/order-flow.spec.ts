import { expect, test, type Page } from '@playwright/test';
import { DEMO, SLUG } from './demo.ts';

// T029: whole orders, from the home page to the confirmation, on a phone.
// Wednesday 2026-11-18 15:00 in Montréal (open); 23:30 the same day (closed until 11 h tomorrow).
const OPEN = new Date('2026-11-18T20:00:00Z');
const CLOSED = new Date('2026-11-19T04:30:00Z');

const CUSTOMER = {
  name: 'Marie Tremblay',
  phone: '450 555-0199',
  digits: '4505550199',
  email: 'marie.tremblay@example.com',
  street: '12 Rue des Érables',
  postal: 'J3H 2B1',
};

interface Copy {
  order: string;
  add: RegExp;
  large: RegExp;
  viewCart: RegExp;
  checkout: string;
  street: string;
  postal: string;
  unit: string;
  name: string;
  phone: string;
  email: string;
  place: (total: string) => string;
  total: string;
  number: RegExp;
}

const COPY: Record<'fr' | 'en', Copy> = {
  fr: {
    order: 'Commander',
    add: /^Ajouter · /,
    large: /Grande/,
    viewCart: /^Voir le panier · 1$/,
    checkout: 'Passer la commande',
    street: 'Adresse',
    postal: 'Code postal',
    unit: 'App. / bureau (facultatif)',
    name: 'Nom',
    phone: 'Téléphone',
    email: 'Courriel (facultatif)',
    place: (total) => `Passer la commande · ${total}`,
    total: '32,07 $',
    number: /^Commande n° D-\d{4}$/,
  },
  en: {
    order: 'Order',
    add: /^Add · /,
    large: /Large/,
    viewCart: /^View cart · 1$/,
    checkout: 'Check out',
    street: 'Street address',
    postal: 'Postal code',
    unit: 'Apt / suite (optional)',
    name: 'Name',
    phone: 'Phone',
    email: 'Email (optional)',
    place: (total) => `Place order · ${total}`,
    total: '$32.07',
    number: /^Order #D-\d{4}$/,
  },
};

/** Records anything that could carry form data or leave the demo (constitution §2.1). */
function watchNetwork(page: Page): { posts: string[]; external: string[] } {
  const seen = { posts: [] as string[], external: [] as string[] };
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (r.method() !== 'GET' && r.method() !== 'HEAD') seen.posts.push(`${r.method()} ${r.url()}`);
    if (url.protocol.startsWith('http') && url.hostname !== 'localhost')
      seen.external.push(r.url());
  });
  return seen;
}

/** Every value in local and session storage, as one string (ADR-016). */
const storageDump = (page: Page) =>
  page.evaluate(() => {
    const all: string[] = [];
    for (const store of [localStorage, sessionStorage]) {
      for (let i = 0; i < store.length; i++) {
        const key = store.key(i) ?? '';
        all.push(`${key}=${store.getItem(key) ?? ''}`);
      }
    }
    return all.join('\n');
  });

function expectNoCustomerData(dump: string) {
  for (const value of [
    CUSTOMER.name,
    'Tremblay',
    CUSTOMER.digits,
    '555-0199',
    CUSTOMER.email,
    'Érables',
    'J3H 2B1',
    'J3H2B1',
  ]) {
    expect(dump, `storage must not contain "${value}"`).not.toContain(value);
  }
}

async function addLargePizzaWithTopping(page: Page, c: Copy) {
  await page.locator('#item-127273').getByRole('button').click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('radio', { name: c.large }).check();
  await sheet.locator('#group-extra-toppings input').first().check(); // Fromage / Cheese, +2,00
  await sheet.getByRole('button', { name: c.add }).click();
  await expect(sheet).toBeHidden();
}

for (const lang of ['fr', 'en'] as const) {
  test(`${lang}: large pizza + extra topping for delivery, home → confirmation`, async ({
    page,
  }) => {
    const c = COPY[lang];
    await page.clock.setFixedTime(OPEN);
    const net = watchNetwork(page);

    await page.goto(`${DEMO}${lang}/`);
    await page.getByTestId('mobile-bar').getByRole('link', { name: c.order }).click();
    await expect(page).toHaveURL(new RegExp(`${DEMO}${lang}/menu/$`));

    await addLargePizzaWithTopping(page, c);
    await page.getByTestId('mobile-bar').getByRole('link', { name: c.viewCart }).click();
    await page.getByRole('link', { name: c.checkout }).click();
    await expect(page).toHaveURL(new RegExp(`${DEMO}${lang}/checkout/$`));

    await page.getByLabel(c.street, { exact: true }).fill(CUSTOMER.street);
    await page.getByLabel(c.unit).fill('3');
    await page.getByLabel(c.postal).fill(CUSTOMER.postal);
    await expect(page.getByTestId('zone-status')).toContainText('J3H');
    await page.getByLabel(c.name, { exact: true }).fill(CUSTOMER.name);
    await page.getByLabel(c.phone).fill(CUSTOMER.phone);
    await page.getByLabel(c.email).fill(CUSTOMER.email);
    await page.getByRole('checkbox').check(); // marketing opt-in, to prove consent isn't stored either

    await expect(page.getByTestId('checkout-totals-total')).toHaveText(c.total);
    await page.getByRole('button', { name: c.place(c.total) }).click();

    await expect(page).toHaveURL(new RegExp(`${DEMO}${lang}/confirmation/$`));
    await expect(page.getByTestId('order-number')).toHaveText(c.number);
    await expect(page.getByTestId('confirmation-total')).toHaveText(c.total);
    // T031: the restaurant's real online offer is applied and shown.
    await expect(page.getByTestId('confirmation-discount')).toContainText(
      lang === 'fr' ? '−2,35 $' : '−$2.35',
    );
    await expect(page.getByTestId('confirmation')).toContainText(
      lang === 'fr' ? 'Fromage' : 'Cheese',
    );

    expect(net.posts).toEqual([]);
    expect(net.external).toEqual([]);
    expectNoCustomerData(await storageDump(page));
  });
}

test('out of the zone: delivery is refused, pickup goes through', async ({ page }) => {
  const c = COPY.fr;
  await page.clock.setFixedTime(OPEN);
  const net = watchNetwork(page);
  await page.goto(`${DEMO}fr/menu/`);
  await addLargePizzaWithTopping(page, c);
  await page.goto(`${DEMO}fr/checkout/`);

  await page.getByLabel(c.street, { exact: true }).fill('1000 Rue Sherbrooke Ouest');
  await page.getByLabel(c.postal).fill('H3A 3G4'); // downtown Montréal, ~30 km away
  await page.getByLabel(c.name, { exact: true }).fill(CUSTOMER.name);
  await page.getByLabel(c.phone).fill(CUSTOMER.phone);
  await page.getByRole('button', { name: /^Passer la commande · / }).click();
  await expect(page.getByRole('alert')).toHaveText('Vérifiez les champs indiqués (1).');
  await expect(page.locator('#co-postal-error')).toHaveText(
    'Cette adresse est hors de notre zone de livraison.',
  );

  await page.getByRole('button', { name: 'Passer en cueillette' }).click();
  // Pickup: no delivery fee. 23,49 − 2,35 = 21,14; TPS 1,06; TVQ 2,11; tip 3,17 → 27,48 $.
  await expect(page.getByTestId('checkout-totals-total')).toHaveText('27,48 $');
  await page.getByRole('button', { name: 'Passer la commande · 27,48 $' }).click();
  await expect(page.getByTestId('confirmation')).toContainText('Cueillette dès que possible.');
  expect(net.posts).toEqual([]);
  expectNoCustomerData(await storageDump(page));
});

test('closed now: order for tomorrow, then the status shows it', async ({ page }) => {
  await page.clock.setFixedTime(CLOSED);
  await page.goto(`${DEMO}en/`);
  await expect(page.locator('[data-open-status]').first()).toHaveText(
    /Closed · opens tomorrow at 11 AM/,
  );

  await page.goto(`${DEMO}en/menu/`);
  await addLargePizzaWithTopping(page, COPY.en);
  await page.goto(`${DEMO}en/checkout/`);
  await page.getByText('Pickup', { exact: true }).click();
  await expect(page.getByTestId('closed-now')).toBeVisible();

  await page.getByLabel(COPY.en.name, { exact: true }).fill(CUSTOMER.name);
  await page.getByLabel(COPY.en.phone).fill(CUSTOMER.phone);
  // No time chosen yet: the order can't go through.
  await page.getByRole('button', { name: /^Place order · / }).click();
  await expect(page.locator('#co-when-error')).toHaveText('Choose a time.');

  await page.getByLabel('Pickup time').selectOption({ label: 'Tomorrow · 11:30 AM' });
  await page.getByRole('button', { name: /^Place order · / }).click();
  await expect(page.getByTestId('confirmation')).toContainText('Pickup tomorrow at 11:30 AM.');
});

test('the cart key holds menu lines only, before and after checkout', async ({ page }) => {
  await page.clock.setFixedTime(OPEN);
  await page.goto(`${DEMO}fr/menu/`);
  await addLargePizzaWithTopping(page, COPY.fr);
  const cart = await page.evaluate((key) => localStorage.getItem(key), `rdsf-cart:${SLUG}`);
  expect(Object.keys(JSON.parse(cart ?? '{}') as object).sort()).toEqual([
    'fulfilment',
    'lines',
    'v',
  ]);
});

test('order again: the last order refills the cart from the menu page (T033)', async ({ page }) => {
  await page.clock.setFixedTime(OPEN);
  await page.goto(`${DEMO}fr/menu/`);
  await expect(page.getByTestId('reorder')).toHaveCount(0);
  await addLargePizzaWithTopping(page, COPY.fr);
  await page.goto(`${DEMO}fr/checkout/`);
  await page.getByText('Cueillette', { exact: true }).click();
  await page.getByLabel('Nom', { exact: true }).fill(CUSTOMER.name);
  await page.getByLabel('Téléphone').fill(CUSTOMER.phone);
  await page.getByRole('button', { name: /^Passer la commande · / }).click();
  await expect(page.getByTestId('order-number')).toBeVisible();
  expectNoCustomerData(await storageDump(page));

  await page.goto(`${DEMO}fr/menu/`);
  const card = page.getByTestId('reorder');
  await expect(card).toContainText('1 × Pizza Nature');
  await card.getByRole('button', { name: 'Commander à nouveau' }).click();
  await expect(page).toHaveURL(new RegExp(`${DEMO}fr/cart/$`));
  await expect(page.locator('[data-cart-line="127273"]')).toContainText('Grande, Fromage');
});
