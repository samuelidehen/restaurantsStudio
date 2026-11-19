// pnpm test:templates [slug…] → builds each restaurant (default: ozias-pizza) with every template and
// checks each in a real browser: axe WCAG 2.2 AA (colour contrast included) and no sideways scroll,
// on home, the menu with the item sheet open, a filled cart, checkout and about (US-4, T040–T042).
// Screenshots land in .cache/templates/<slug>/<template>/, with a side-by-side
// .cache/templates/index.html for choosing templates (Gate 5).
import AxeBuilder from '@axe-core/playwright';
import { chromium, devices, type Page } from '@playwright/test';
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { logoPath } from '../site/src/lib/data.ts';
import { logoColors } from '../site/src/lib/palette.ts';
import {
  brandColors,
  resolvePalette,
  TEMPLATE_DEFAULTS,
  type TemplateName,
} from '../site/src/lib/tokens.ts';

const SLUGS = process.argv.slice(2).length ? process.argv.slice(2) : ['ozias-pizza'];
const PORT = 4398;
const CONTENT = resolve('content/restaurants');
const demoPath = (slug: string) => {
  const { token } = JSON.parse(readFileSync(join(CONTENT, slug, 'deploy.json'), 'utf8')) as {
    token: string;
  };
  return `/${slug}-${token}/`;
};
const SHOTS = resolve('.cache/templates');
const work = mkdtempSync(join(tmpdir(), 'rdsf-templates-'));
const templates = Object.keys(TEMPLATE_DEFAULTS) as TemplateName[];

function build(SLUG: string, template: TemplateName): string {
  const DEMO = demoPath(SLUG);
  const content = join(work, SLUG, template, 'content');
  cpSync(join(CONTENT, SLUG), join(content, SLUG), { recursive: true });
  // The template is the only change; the restaurant's own brand colours (if any) stay.
  const brandFile = join(content, SLUG, 'brand.json');
  let brand: Record<string, unknown> = {};
  try {
    brand = JSON.parse(readFileSync(brandFile, 'utf8')) as Record<string, unknown>;
  } catch {
    // no brand.json: template defaults
  }
  writeFileSync(brandFile, JSON.stringify({ ...brand, template }));
  const dist = join(work, SLUG, template, 'dist');
  execFileSync('pnpm', ['--filter', '@rdsf/site', 'exec', 'astro', 'build'], {
    stdio: 'ignore',
    env: {
      ...process.env,
      SLUG,
      CONTENT_DIR: content,
      DEMO_BASE: DEMO,
      DEMO_OUT: join(dist, DEMO),
    },
  });
  return dist;
}

async function audit(page: Page, label: string, failures: string[]): Promise<void> {
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  for (const v of axe.violations)
    for (const n of v.nodes)
      failures.push(`${label}: ${v.id} ${n.target.join(' ')} ${n.any[0]?.message ?? ''}`);
  const overflow = await page.evaluate<number>(
    'document.documentElement.scrollWidth - document.documentElement.clientWidth',
  );
  if (overflow > 0) failures.push(`${label}: scrolls sideways by ${String(overflow)}px`);
}

let failed = 0;
const browser = await chromium.launch();
try {
  for (const SLUG of SLUGS)
    for (const template of templates) {
      const DEMO = demoPath(SLUG);
      const dist = build(SLUG, template);
      const server = spawn(
        'pnpm',
        ['exec', 'tsx', 'scripts/serve-dist.ts', '--port', String(PORT), '--dir', dist],
        {
          stdio: 'ignore',
        },
      );
      try {
        const context = await browser.newContext({
          ...devices['Pixel 7'],
          baseURL: `http://localhost:${String(PORT)}`,
        });
        const page = await context.newPage();
        for (let i = 0; i < 50; i++) {
          try {
            await page.goto(`${DEMO}fr/`);
            break;
          } catch {
            await new Promise((r) => setTimeout(r, 200));
          }
        }
        const shots = join(SHOTS, SLUG, template);
        mkdirSync(shots, { recursive: true });
        const failures: string[] = [];
        const shot = (name: string) =>
          page.screenshot({ path: join(shots, `${name}.png`), fullPage: name !== 'item-sheet' });

        await page.goto(`${DEMO}fr/`);
        // The theme must actually apply: computed colours equal the resolved palette.
        const rgb = (hex: string) =>
          `rgb(${[1, 3, 5].map((i) => String(parseInt(hex.slice(i, i + 2), 16))).join(', ')})`;
        const brand = JSON.parse(
          readFileSync(join(work, SLUG, template, 'content', SLUG, 'brand.json'), 'utf8'),
        ) as { colors?: Record<string, string> };
        const logo = await logoColors(logoPath(SLUG, CONTENT));
        const expected = resolvePalette({
          template,
          colors: brandColors(template, logo, brand.colors),
        });
        const actual = await page.evaluate<string[]>(
          '[getComputedStyle(document.body).backgroundColor, getComputedStyle(document.body).color]',
        );
        if (actual.join() !== [rgb(expected.bg), rgb(expected.text)].join())
          failures.push(
            `theme not applied: body is ${actual.join(' on ')}, expected ${expected.text} on ${expected.bg}`,
          );
        await audit(page, 'fr/', failures);
        await page.screenshot({ path: join(shots, 'first-screen.png') });
        await shot('home');

        await page.goto(`${DEMO}fr/menu/`);
        await audit(page, 'fr/menu/', failures);
        await shot('menu');
        // The first item that has required choices, so the sheet shows options.
        await page.locator('[id^="item-"]').first().getByRole('button').click();
        const sheet = page.getByRole('dialog');
        if (await sheet.getByRole('radio').count()) await sheet.getByRole('radio').first().check();
        await audit(page, 'item sheet', failures);
        await shot('item-sheet');
        await sheet.getByRole('button', { name: /^Ajouter · / }).click();

        await page.goto(`${DEMO}fr/cart/`);
        await page.locator('[data-cart-line]').first().waitFor();
        await audit(page, 'fr/cart/ (1 item)', failures);
        await shot('cart');

        for (const p of ['fr/checkout/', 'en/about/']) {
          await page.goto(`${DEMO}${p}`);
          await audit(page, p, failures);
        }
        await shot('about');
        await context.close();

        if (failures.length) {
          failed++;
          console.error(`✗ ${SLUG} · ${template}\n  ${failures.join('\n  ')}`);
        } else console.log(`✓ ${SLUG} · ${template}: axe WCAG 2.2 AA clean, no sideways scroll`);
      } finally {
        server.kill();
      }
    }
} finally {
  await browser.close();
  rmSync(work, { recursive: true, force: true });
}

// Side-by-side first screens: one row per restaurant, one column per template.
const cell = (slug: string, t: string) =>
  `<td><a href="${slug}/${t}/home.png"><img src="${slug}/${t}/first-screen.png" alt="${slug}, ${t}" width="270"></a></td>`;
writeFileSync(
  join(SHOTS, 'index.html'),
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Templates</title>
<style>body{font:15px system-ui;margin:16px;background:#f6f5f2}table{border-spacing:12px}th{text-align:left}img{display:block;border-radius:10px;box-shadow:0 1px 4px #0003}</style>
<h1>Templates side by side</h1><p>Tap a screen for the full page.</p>
<table><tr><th></th>${templates.map((t) => `<th>${t}</th>`).join('')}</tr>
${SLUGS.map((slug) => `<tr><th>${slug}</th>${templates.map((t) => cell(slug, t)).join('')}</tr>`).join('\n')}
</table>`,
);
console.log('Comparison: .cache/templates/index.html');
if (failed) process.exitCode = 1;
