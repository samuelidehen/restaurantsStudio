// pnpm data:fetch <slug…> [--force]
// pnpm data:fetch --batch [--city Montréal] [--limit 10] [--force]
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import type { Restaurant } from '@rdsf/schema';
import { MenuFetcher } from '../fetch-menu.ts';

const CONTENT = 'content/restaurants';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    batch: { type: 'boolean', default: false },
    city: { type: 'string' },
    limit: { type: 'string' },
    force: { type: 'boolean', default: false },
  },
});

const known = new Set(readdirSync(CONTENT));
let slugs = positionals;
if (values.batch) {
  slugs = [...known].filter((slug) => {
    if (!values.city) return true;
    const r = JSON.parse(
      readFileSync(join(CONTENT, slug, 'restaurant.json'), 'utf8'),
    ) as Restaurant;
    return r.address.city.localeCompare(values.city, 'fr', { sensitivity: 'base' }) === 0;
  });
  if (values.limit) slugs = slugs.slice(0, Number(values.limit));
}
if (slugs.length === 0) {
  console.error('Usage: pnpm data:fetch <slug…> | --batch [--city X] [--limit N] [--force]');
  process.exit(1);
}
const unknown = slugs.filter((s) => !known.has(s));
if (unknown.length) {
  console.error(`Unknown slug(s): ${unknown.join(', ')}. Run pnpm data:import first.`);
  process.exit(1);
}

const fetcher = new MenuFetcher({ cacheDir: '.cache', force: values.force, log: console.log });
const results = await fetcher.fetchMenus(slugs);
const count = (status: string) => results.filter((r) => r.status === status).length;
console.log(
  `\n${String(results.length)} pages: ${String(count('fetched'))} fetched, ${String(count('cached'))} cached, ` +
    `${String(count('blocked'))} blocked, ${String(count('failed'))} failed`,
);
for (const r of results) {
  if (r.status === 'blocked' || r.status === 'failed')
    console.log(`  ${r.status} ${r.slug} ${r.lang}: ${r.reason}`);
}
if (count('failed') + count('blocked') > 0) process.exitCode = 1;
