import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Demo-safety checks (constitution §2.1) against the CI fixture. T020+ extends these to real demos.
test.describe('empty demo fixture', () => {
  test('shows the demo banner and is noindexed by meta and header', async ({ page }) => {
    const response = await page.goto('/empty-demo/');
    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex,nofollow',
    );
    await expect(page.getByTestId('demo-banner')).toContainText('Haven Studios');
  });

  test('robots.txt disallows everything', async ({ request }) => {
    const body = await (await request.get('/robots.txt')).text();
    expect(body).toContain('Disallow: /');
  });

  test('makes no outbound POST requests', async ({ page }) => {
    const posts: string[] = [];
    page.on('request', (req) => {
      if (req.method() === 'POST') posts.push(req.url());
    });
    await page.goto('/empty-demo/');
    await page.waitForLoadState('networkidle');
    expect(posts).toEqual([]);
  });

  test('has no axe violations (WCAG 2.2 AA)', async ({ page }) => {
    await page.goto('/empty-demo/');
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});
