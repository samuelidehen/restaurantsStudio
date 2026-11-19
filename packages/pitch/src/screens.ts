// Demo screenshots for the pitch (T050, US-7 AC1): phone and desktop; home, menu and a filled cart.
import { devices, type Browser, type BrowserContextOptions, type Page } from '@playwright/test';
import { join } from 'node:path';

export const SCREENS = ['home', 'menu', 'cart'] as const;
export type Screen = (typeof SCREENS)[number];

export const VIEWPORTS = {
  // iPhone sizing and touch, rendered by Chromium (the only engine the project installs).
  iphone: { ...devices['iPhone 15'], defaultBrowserType: undefined },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
} satisfies Record<string, BrowserContextOptions & { defaultBrowserType?: unknown }>;
export type ViewportName = keyof typeof VIEWPORTS;

/** The file name for a screenshot: `iphone-home.png`. */
export const screenFile = (viewport: ViewportName, screen: Screen) => `${viewport}-${screen}.png`;

/** Adds the first menu item (with its first required choice) to the cart. */
async function addFirstItem(page: Page): Promise<void> {
  await page.locator('[id^="item-"]').first().getByRole('button').click();
  const sheet = page.getByRole('dialog');
  if (await sheet.getByRole('radio').count()) await sheet.getByRole('radio').first().check();
  await sheet.getByRole('button', { name: /^(Ajouter|Add) · / }).click();
}

/**
 * Screenshots of one demo (served at `demoUrl`, ending in `/`) into `outDir`. The first screen
 * only (not the full page), as a phone or laptop would show it; French, the default language.
 * Returns the files written.
 */
export async function captureScreens(
  browser: Browser,
  demoUrl: string,
  outDir: string,
): Promise<string[]> {
  const written: string[] = [];
  for (const [name, options] of Object.entries(VIEWPORTS) as [
    ViewportName,
    BrowserContextOptions,
  ][]) {
    const context = await browser.newContext(options);
    const page = await context.newPage();
    const shot = async (screen: Screen) => {
      const file = join(outDir, screenFile(name, screen));
      // Let web fonts and lazy images settle so the shot matches what a visitor sees.
      await page.evaluate('document.fonts.ready');
      // Library photos are deferred until after load (ADR-029): wait for them, then for the ones on screen.
      await page.waitForFunction('!document.querySelector("img[data-photo]")', null, {
        timeout: 10_000,
      });
      await page.waitForFunction(
        `[...document.images].every((i) => { const r = i.getBoundingClientRect(); return r.bottom < 0 || r.top > innerHeight || i.complete; })`,
        null,
        { timeout: 10_000 },
      );
      await page.screenshot({ path: file, animations: 'disabled' });
      written.push(file);
    };
    await page.goto(`${demoUrl}fr/`, { waitUntil: 'networkidle' });
    await shot('home');
    await page.goto(`${demoUrl}fr/menu/`, { waitUntil: 'networkidle' });
    await shot('menu');
    await addFirstItem(page);
    await page.goto(`${demoUrl}fr/cart/`, { waitUntil: 'networkidle' });
    await page.locator('[data-cart-line]').first().waitFor();
    await shot('cart');
    await context.close();
  }
  return written;
}
