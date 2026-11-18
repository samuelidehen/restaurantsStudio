import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { DEMO, horizontalOverflow } from './demo.ts';

// Demo safety (constitution §2.1) on every page of the pilot demo.
const PAGES = [
  'fr/',
  'en/',
  'fr/menu/',
  'en/menu/',
  'fr/cart/',
  'en/cart/',
  'fr/checkout/',
  'en/checkout/',
  'fr/confirmation/',
  'en/confirmation/',
  'fr/about/',
  'en/about/',
  'fr/catering/',
  'en/catering/',
  'fr/privacy/',
  'en/privacy/',
  'fr/terms/',
  'en/terms/',
];

test.describe('demo safety', () => {
  for (const page of PAGES) {
    test(`${page}: banner, meta noindex and X-Robots-Tag`, async ({ page: p }) => {
      const response = await p.goto(DEMO + page);
      expect(response?.status()).toBe(200);
      expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
      await expect(p.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
      await expect(p.getByTestId('demo-banner')).toContainText('Haven Studios');
      // Mobile-first (constitution §3): nothing scrolls sideways on a phone.
      expect(await horizontalOverflow(p)).toBeLessThanOrEqual(0);
    });
  }

  test('French is the default: the demo root redirects to /fr/', async ({ page }) => {
    await page.goto(DEMO);
    await expect(page).toHaveURL(new RegExp(`${DEMO}fr/$`));
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr-CA');
  });

  test('robots.txt disallows everything and there is no sitemap', async ({ request }) => {
    expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /');
    expect((await request.get('/sitemap.xml')).status()).toBe(404);
    expect((await request.get(`${DEMO}sitemap-index.xml`)).status()).toBe(404);
  });

  for (const page of PAGES) {
    test(`${page}: no axe violations (WCAG 2.2 AA)`, async ({ page: p }) => {
      await p.goto(DEMO + page);
      const results = await new AxeBuilder({ page: p })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(results.violations).toEqual([]);
    });
  }
});
