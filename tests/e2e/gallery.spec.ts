import { expect, test } from '@playwright/test';
import { DEMO, SLUG } from './demo.ts';

// Built by `pnpm demo:gallery` after `pnpm demo:build` (T044, ADR-014).
test('private gallery: noindexed, lists the demo with a thumbnail and working FR/EN links', async ({
  page,
  request,
}) => {
  const res = await page.goto('/gallery/');
  expect(res?.status()).toBe(200);
  expect(res?.headers()['x-robots-tag']).toContain('noindex');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');

  const card = page.locator(`li[data-slug="${SLUG}"]`);
  await expect(card.getByRole('heading', { level: 2 })).toHaveText('Ozias Pizza');
  const thumb = await card.locator('img').getAttribute('src');
  expect((await request.get(`/gallery/${thumb ?? ''}`)).status()).toBe(200);

  await card.getByRole('link', { name: 'EN' }).click();
  await expect(page).toHaveURL(new RegExp(`${DEMO}en/$`));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ozias Pizza');
});
