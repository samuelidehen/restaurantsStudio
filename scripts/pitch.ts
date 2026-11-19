// pnpm pitch <slug…> [--no-audit] [--no-lighthouse] → pitch-kit/<slug>/ (US-7):
//   screens/     screenshots of the built demo (T050)
//   audit.json   the restaurant's current site next to the demo (T051)
//   one-pager.pdf (+ .html)  bilingual before/after, Letter (T052)
//   table-tent.pdf (+ .html) QR to the demo menu, French and English faces (T053)
// Build the demos first: pnpm demo:build <slug…>.
import { chromium, type Browser, type Page } from '@playwright/test';
import { Audit, missingStudioFields, Studio } from '@rdsf/schema';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import {
  analyzeHtml,
  captureScreens,
  checkSite,
  findCurrentSite,
  lighthouseScores,
  onePagerHtml,
  qrSvg,
  tableTentHtml,
} from '../packages/pitch/src/index.ts';
import { logoPath, loadSiteData } from '../site/src/lib/data.ts';
import { checkoutOffer } from '../site/src/lib/home.ts';
import { logoColors } from '../site/src/lib/palette.ts';
import { siteTemplate } from '../site/src/lib/template.ts';
import { brandColors, resolvePalette } from '../site/src/lib/tokens.ts';
import sharp from 'sharp';
import { serveDist } from './lib/serve.ts';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    'no-audit': { type: 'boolean', default: false },
    'no-lighthouse': { type: 'boolean', default: false },
  },
});
if (!positionals.length) {
  console.error('Usage: pnpm pitch <slug…>');
  process.exit(1);
}
const CONTENT = resolve('content/restaurants');
const DIST = resolve('dist');
const OUT = resolve('pitch-kit');
const PORT = 4396;

const demoDir = (slug: string) => {
  const file = join(CONTENT, slug, 'deploy.json');
  if (!existsSync(file)) throw new Error(`${slug}: no deploy.json. Run pnpm demo:build ${slug}`);
  const { token } = JSON.parse(readFileSync(file, 'utf8')) as { token: string };
  return `${slug}-${token}`;
};

const missing = positionals.filter((s) => !existsSync(join(DIST, demoDir(s), 'fr', 'index.html')));
if (missing.length) {
  console.error(`Not built: ${missing.join(', ')}. Run pnpm demo:build ${missing.join(' ')}`);
  process.exit(1);
}

const studio = Studio.parse(JSON.parse(readFileSync('content/studio.json', 'utf8')));
const missingContact = missingStudioFields(studio);
if (missingContact.length)
  console.warn(
    `⚠ content/studio.json has no ${missingContact.join(', ')}: PDFs are marked as drafts.`,
  );
const FONT = `data:font/woff2;base64,${readFileSync(
  resolve('site/node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2'),
).toString('base64')}`;

const server = await serveDist(DIST, PORT);
const browser = await chromium.launch();
try {
  for (const slug of positionals) {
    const out = join(OUT, slug, 'screens');
    mkdirSync(out, { recursive: true });
    const files = await captureScreens(browser, `${server.origin}/${demoDir(slug)}/`, out);
    console.log(`✓ ${slug}: ${String(files.length)} screenshots → ${relative('.', out)}/`);
    if (!values['no-audit']) await audit(slug, `${server.origin}/${demoDir(slug)}/`);
    await documents(browser, slug);
  }
} finally {
  await browser.close();
  server.stop();
}

/** audit.json (T051): the current site (if any) and the demo, checked the same way. */
async function audit(slug: string, demoUrl: string): Promise<void> {
  const { restaurant, brand } = loadSiteData(slug, CONTENT);
  const lh = (url: string, skip?: string[]) =>
    values['no-lighthouse']
      ? Promise.resolve(undefined)
      : lighthouseScores(url, chromium.executablePath(), skip);
  const found = await findCurrentSite(restaurant, brand.currentSite);
  let current: Audit['current'] = { url: null, source: 'none' };
  if (found) {
    const checked = await checkSite(found.url, found.page);
    current =
      'error' in checked
        ? { url: found.url, source: found.source, error: checked.error }
        : {
            url: checked.url,
            source: found.source,
            checks: checked.checks,
            ...(await lh(checked.url).then(
              (lighthouse) => (lighthouse ? { lighthouse } : {}),
              (err: unknown) => ({ error: `Lighthouse: ${String(err)}` }),
            )),
          };
  }
  // The demo is served locally, so its address is rewritten to the public one it will have.
  const demoHtml = await (await fetch(`${demoUrl}fr/`)).text();
  const publicUrl = `${process.env['DEMO_ORIGIN'] ?? 'https://haven-demos.pages.dev'}/${demoDir(slug)}/fr/`;
  // Demos are noindexed on purpose; the client's production site won't be (ADR-028).
  const lighthouse = await lh(`${demoUrl}fr/`, ['is-crawlable']);
  const report = Audit.parse({
    slug,
    auditedAt: new Date().toISOString(),
    current,
    demo: {
      url: publicUrl,
      checks: analyzeHtml(demoHtml, publicUrl),
      ...(lighthouse && { lighthouse }),
    },
  });
  writeFileSync(join(OUT, slug, 'audit.json'), `${JSON.stringify(report, null, 2)}\n`);
  const where = current.url ? `${current.url} (${current.source})` : 'no site found';
  console.log(`  ↳ audit: ${where}${current.error ? ` · ${current.error}` : ''}`);
}

/** Fails when anything spills past the bottom of a printed page (a long name, a long URL). */
async function assertFits(page: Page, what: string): Promise<void> {
  const overflow = await page.evaluate<number[]>(
    `[...document.querySelectorAll('.page')].map((p) => Math.max(...[...p.querySelectorAll('*')]
      .filter((e) => !e.closest('.draft')).map((e) => e.getBoundingClientRect().bottom))
      - p.getBoundingClientRect().bottom)`,
  );
  if (overflow.some((px) => px > 0.5))
    throw new Error(`${what} doesn't fit its page (overflow ${overflow.join(', ')} px)`);
}

function dataUri(buf: Buffer, type: string): string {
  return `data:${type};base64,${buf.toString('base64')}`;
}

/** one-pager.pdf (T052) from audit.json and the screenshots, in the restaurant's colours. */
async function documents(browser: Browser, slug: string): Promise<void> {
  const dir = join(OUT, slug);
  const auditFile = join(dir, 'audit.json');
  if (!existsSync(auditFile)) {
    console.warn(`  ↳ no audit.json; run without --no-audit first to make the PDFs`);
    return;
  }
  const audit = Audit.parse(JSON.parse(readFileSync(auditFile, 'utf8')));
  const { restaurant, brand } = loadSiteData(slug, CONTENT);
  const template = siteTemplate(restaurant, brand);
  const logoFile = logoPath(slug, CONTENT);
  const palette = resolvePalette({
    template,
    colors: brandColors(template, await logoColors(logoFile), brand.colors),
  });
  const logo = logoFile
    ? dataUri(
        await sharp(readFileSync(logoFile)).resize(300, 300, { fit: 'inside' }).png().toBuffer(),
        'image/png',
      )
    : undefined;
  const colors = {
    primary: palette.primary,
    ink: palette.ink,
    accent: palette.accent,
    onAccent: palette.onAccent,
  };
  const offerPercent = checkoutOffer(restaurant, new Date())?.percentOff;
  const html = onePagerHtml({
    name: restaurant.name,
    city: restaurant.address.city,
    audit,
    phoneShot: dataUri(
      await sharp(join(dir, 'screens', 'iphone-home.png'))
        .resize({ width: 700 })
        .jpeg({ quality: 85 })
        .toBuffer(),
      'image/jpeg',
    ),
    logo,
    font: FONT,
    qrSvg: await qrSvg(audit.demo.url),
    colors,
    studio,
    offerPercent,
  });
  writeFileSync(join(dir, 'one-pager.html'), html);
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate('document.fonts.ready');
  await assertFits(page, 'one-pager');
  await page.pdf({ path: join(dir, 'one-pager.pdf'), format: 'Letter', printBackground: true });
  console.log(`  ↳ one-pager.pdf`);

  const menuUrl = new URL('menu/', audit.demo.url).href;
  const tent = tableTentHtml({
    name: restaurant.name,
    logo,
    font: FONT,
    colors,
    offerPercent,
    url: menuUrl,
    qrSvg: await qrSvg(menuUrl),
    studioName: studio.name,
  });
  writeFileSync(join(dir, 'table-tent.html'), tent);
  await page.setContent(tent, { waitUntil: 'load' });
  await page.evaluate('document.fonts.ready');
  await assertFits(page, 'table tent');
  await page.pdf({ path: join(dir, 'table-tent.pdf'), format: 'Letter', printBackground: true });
  await page.close();
  console.log(`  ↳ table-tent.pdf`);
}
