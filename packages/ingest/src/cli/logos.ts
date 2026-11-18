// pnpm data:logos <slug…>   → content/restaurants/<slug>/assets/logo.* + assets.json (T016, ADR-006)
import { parseArgs } from 'node:util';
import { MenuFetcher, readCached } from '../fetch-menu.ts';
import { fetchLogo } from '../logos.ts';

const { positionals: slugs } = parseArgs({ allowPositionals: true });
if (slugs.length === 0) {
  console.error('Usage: pnpm data:logos <slug…>   (run pnpm data:fetch first)');
  process.exit(1);
}

const fetcher = new MenuFetcher({ cacheDir: '.cache', log: console.log });
let failed = 0;
for (const slug of slugs) {
  const html = readCached('.cache', slug, 'fr');
  if (!html) {
    console.error(`✗ ${slug}: not in the cache; run pnpm data:fetch ${slug}`);
    failed++;
    continue;
  }
  const r = await fetchLogo(fetcher, 'content/restaurants', slug, html, new Date().toISOString());
  if (r.status === 'fetched' || r.status === 'cached')
    console.log(`✓ ${slug}: ${r.status} ${r.file}`);
  else {
    console.error(`✗ ${slug}: ${r.status}: ${r.reason}`);
    failed++;
  }
}
if (failed) process.exitCode = 1;
