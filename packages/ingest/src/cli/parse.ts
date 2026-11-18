// pnpm data:parse <slug…> | --all   → content/restaurants/<slug>/{menu.json, review.md},
// applying the hand-written menu-overrides.json if present (ADR-022),
// and enriches restaurant.json from the pages' JSON-LD (T015, ADR-019).
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { MenuOverrides, Restaurant, parseOrThrow } from '@rdsf/schema';
import { enrichRestaurant } from '../enrich.ts';
import { cacheFile, readCached } from '../fetch-menu.ts';
import { applyOverrides, unresolvedNotes } from '../overrides.ts';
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
    const restaurantFile = join(CONTENT, slug, 'restaurant.json');
    const restaurant = Restaurant.parse(JSON.parse(readFileSync(restaurantFile, 'utf8')));
    const parsed = parseMenu({
      slug,
      frHtml,
      enHtml,
      fetchedAt: statSync(cacheFile(CACHE, slug, 'fr')).mtime.toISOString(),
      currency: restaurant.address.country === 'United States' ? 'USD' : 'CAD',
    });
    const overridesFile = join(CONTENT, slug, 'menu-overrides.json');
    const overrides = existsSync(overridesFile)
      ? parseOrThrow(MenuOverrides, JSON.parse(readFileSync(overridesFile, 'utf8')), {
          slug,
          file: 'menu-overrides.json',
        })
      : {};
    const { menu, notes } = applyOverrides(parsed.menu, overrides);
    const review = [...unresolvedNotes(parsed.review, overrides), ...notes];
    writeFileSync(join(CONTENT, slug, 'menu.json'), `${JSON.stringify(menu, null, 2)}\n`);
    writeFileSync(join(CONTENT, slug, 'review.md'), formatReview(menu, review));
    const enriched = enrichRestaurant({
      restaurant,
      frHtml,
      enHtml,
      menu,
      now: new Date().toISOString(),
    });
    if (enriched.enrichedAt !== restaurant.enrichedAt) {
      writeFileSync(restaurantFile, `${JSON.stringify(enriched, null, 2)}\n`);
    }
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
