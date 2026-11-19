// pnpm demo:gallery [--no-thumbs] → dist/gallery/ (T044, ADR-014): every built demo in dist/, with a
// first-screen phone thumbnail. Private: Cloudflare Access guards /gallery* (T061), and it's noindexed.
import { chromium, devices } from '@playwright/test';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { parseCsvRecords } from '../packages/ingest/src/csv.ts';
import { siteTemplate } from '../site/src/lib/template.ts';
import { galleryHtml, type GalleryEntry } from './lib/gallery.ts';

const { values } = parseArgs({ options: { 'no-thumbs': { type: 'boolean', default: false } } });
const CONTENT = resolve('content/restaurants');
const DIST = resolve('dist');
const OUT = join(DIST, 'gallery');
const PORT = 4397;
const STUDIO = 'Haven Studios';

const readJson = <T>(file: string, fallback: T): T =>
  existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : fallback;

const leads = existsSync('data/leads.csv')
  ? parseCsvRecords(readFileSync('data/leads.csv', 'utf8'))
  : [];
const statusOf = (slug: string) => leads.find((l) => l['slug'] === slug)?.['status'] || undefined;

const entries: GalleryEntry[] = [];
for (const slug of readdirSync(CONTENT)) {
  const { token } = readJson<{ token?: string }>(join(CONTENT, slug, 'deploy.json'), {});
  const dir = `${slug}-${token ?? ''}`;
  if (!token || !existsSync(join(DIST, dir, 'fr', 'index.html'))) continue;
  const r = readJson<{ name: string; address: { city: string }; cuisine: string[] }>(
    join(CONTENT, slug, 'restaurant.json'),
    { name: slug, address: { city: '' }, cuisine: [] },
  );
  const menu = readJson<{ sections: { items: unknown[] }[] }>(join(CONTENT, slug, 'menu.json'), {
    sections: [],
  });
  const brand = readJson<{ template?: 'classic' | 'modern' | 'fresh' }>(
    join(CONTENT, slug, 'brand.json'),
    {},
  );
  entries.push({
    slug,
    dir,
    name: r.name,
    city: r.address.city,
    cuisine: r.cuisine,
    template: siteTemplate(r, brand),
    items: menu.sections.reduce((n, s) => n + s.items.length, 0),
    status: statusOf(slug),
  });
}
if (!entries.length) {
  console.error('No built demos in dist/. Run pnpm demo:build <slug…> first.');
  process.exit(1);
}

mkdirSync(join(OUT, 'thumbs'), { recursive: true });
if (!values['no-thumbs']) {
  const server = spawn(
    'pnpm',
    ['exec', 'tsx', 'scripts/serve-dist.ts', '--port', String(PORT), '--dir', DIST],
    {
      stdio: 'ignore',
    },
  );
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      ...devices['Pixel 7'],
      baseURL: `http://localhost:${String(PORT)}`,
    });
    const page = await context.newPage();
    for (const e of entries) {
      for (let i = 0; ; i++) {
        try {
          await page.goto(`/${e.dir}/fr/`, { waitUntil: 'networkidle' });
          break;
        } catch (err) {
          if (i > 50) throw err;
          await new Promise((r) => setTimeout(r, 200));
        }
      }
      const png = await page.screenshot();
      await sharp(png)
        .resize({ width: 360 })
        .webp({ quality: 78 })
        .toFile(join(OUT, 'thumbs', `${e.slug}.webp`));
      e.thumb = `thumbs/${e.slug}.webp`;
      console.log(`  ↳ ${e.slug}`);
    }
  } finally {
    await browser.close();
    server.kill();
  }
}

writeFileSync(join(OUT, 'index.html'), galleryHtml(entries, new Date(), STUDIO));
console.log(`✓ gallery → dist/gallery/ (${String(entries.length)} demos)`);
