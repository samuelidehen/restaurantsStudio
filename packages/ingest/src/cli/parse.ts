// pnpm data:parse <slug…> | --all   → content/restaurants/<slug>/{menu.json, review.md}
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { Restaurant } from '@rdsf/schema';
import { cacheFile, readCached } from '../fetch-menu.ts';
import { parseMenu } from '../parse-menu.ts';
import { formatReview } from '../review.ts';

const CONTENT = 'content/restaurants';
const CACHE = '.cache';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { all: { type: 'boolean', default: false } },
});

const slugs = values.all
  ? readdirSync(CONTENT).filter((s) => existsSync(cacheFile(CACHE, s, 'fr')))
  : positionals;
if (slugs.length === 0) {
  console.error('Usage: pnpm data:parse <slug…> | --all');
  process.exit(1);
}

let failed = 0;
for (const slug of slugs) {
  const frHtml = readCached(CACHE, slug, 'fr');
  const enHtml = readCached(CACHE, slug, 'en');
  if (!frHtml || !enHtml) {
    console.error(`✗ ${slug}: not in the cache; run pnpm data:fetch ${slug}`);
    failed++;
    continue;
  }
  try {
    const restaurant = Restaurant.parse(
      JSON.parse(readFileSync(join(CONTENT, slug, 'restaurant.json'), 'utf8')),
    );
    const { menu, review } = parseMenu({
      slug,
      frHtml,
      enHtml,
      fetchedAt: statSync(cacheFile(CACHE, slug, 'fr')).mtime.toISOString(),
      currency: restaurant.address.country === 'United States' ? 'USD' : 'CAD',
    });
    writeFileSync(join(CONTENT, slug, 'menu.json'), `${JSON.stringify(menu, null, 2)}\n`);
    writeFileSync(join(CONTENT, slug, 'review.md'), formatReview(menu, review));
    const count = menu.sections.reduce((n, s) => n + s.items.length, 0);
    console.log(
      `✓ ${slug}: ${String(menu.sections.length)} sections, ${String(count)} items, ${String(review.length)} to review`,
    );
  } catch (err) {
    console.error(`✗ ${slug}: ${err instanceof Error ? err.message : String(err)}`);
    failed++;
  }
}
if (failed) process.exitCode = 1;
