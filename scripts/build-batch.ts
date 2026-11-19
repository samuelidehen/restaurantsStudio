// pnpm demo:batch [--city X] [--cuisine pizza] [--type standalone] [--limit N] [--jobs 3]
//                 [--build-only] [slug…]
// (T060): fetch (polite, cache first) → parse → build in parallel → summary table.
// --build-only builds from the committed content as is (no network, no re-parse): demos:deploy.
// Slugs given explicitly skip the filters. The table is also written to .cache/batch-report.md.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { batchTable, selectBatch, type BatchRow, type Candidate } from './lib/batch.ts';
import { buildDemo, CONTENT, pool, prepareWorker, siteMode, writeDemoGuards } from './lib/build.ts';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    city: { type: 'string' },
    cuisine: { type: 'string' },
    type: { type: 'string' },
    limit: { type: 'string' },
    jobs: { type: 'string', default: '3' },
    'build-only': { type: 'boolean', default: false },
  },
});

const readJson = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'));
const all: Candidate[] = readdirSync(CONTENT)
  .filter((slug) => existsSync(join(CONTENT, slug, 'restaurant.json')))
  .map((slug) => {
    const r = readJson(join(CONTENT, slug, 'restaurant.json')) as {
      name: string;
      address: { city: string };
      cuisine: string[];
      type: string;
    };
    return { slug, name: r.name, city: r.address.city, cuisine: r.cuisine, type: r.type };
  });

const batch = positionals.length
  ? all.filter((r) => positionals.includes(r.slug))
  : selectBatch(all, {
      city: values.city,
      cuisine: values.cuisine,
      type: values.type,
      limit: values.limit ? Number(values.limit) : undefined,
    });
const unknown = positionals.filter((s) => !all.some((r) => r.slug === s));
if (unknown.length) console.error(`Unknown slugs: ${unknown.join(', ')}`);
if (!batch.length) {
  console.error('No restaurant matches. Try fewer filters, or run pnpm data:import first.');
  process.exit(1);
}
console.log(`Batch: ${String(batch.length)} restaurant(s)`);
const slugs = batch.map((r) => r.slug);

// Fetch and parse run one after the other: the fetcher keeps to 1 request/second and reads the
// cache first, so restaurants already fetched cost no request.
const run = (script: string, args: string[]) => {
  try {
    execFileSync('pnpm', ['-s', script, ...args], { stdio: 'inherit' });
  } catch {
    // Per-restaurant failures are reported by the script and show up as missing menus below.
  }
};
if (!values['build-only']) {
  run('data:fetch', slugs);
  run('data:parse', slugs);
}

const jobs = Math.max(1, Number(values.jobs));
console.log(`Building with ${String(jobs)} at a time…`);
const roots = Array.from({ length: Math.min(jobs, slugs.length) }, (_, n) => prepareWorker(n));
const results = await pool(slugs, jobs, async (slug, w) => {
  const r = await buildDemo(slug, roots[w] ? { root: roots[w] } : {});
  console.log(`${r.ok ? '✓' : '✗'} ${slug} (${(r.ms / 1000).toFixed(1)} s)`);
  return r;
});
if (siteMode() === 'demo') writeDemoGuards();

const rows: BatchRow[] = batch.map((c, i) => {
  const r = results[i];
  const menuFile = join(CONTENT, c.slug, 'menu.json');
  const items = existsSync(menuFile)
    ? (readJson(menuFile) as { sections: { items: { flags: string[] }[] }[] }).sections.flatMap(
        (s) => s.items,
      )
    : undefined;
  return {
    slug: c.slug,
    name: c.name,
    items: items?.length,
    flagged: items?.filter((it) => it.flags.length).length,
    status: r?.ok ? 'ok' : `failed: ${(r?.log ?? '').trim().split('\n').pop() ?? ''}`,
    seconds: r?.ms ? r.ms / 1000 : undefined,
    path: r?.ok && r.dir ? `dist/${r.dir}/` : undefined,
  };
});
const table = batchTable(rows);
console.log(`\n${table}\n`);
mkdirSync('.cache', { recursive: true });
writeFileSync('.cache/batch-report.md', `# demo:batch ${new Date().toISOString()}\n\n${table}\n`);
const failed = results.filter((r) => !r.ok).length;
console.log(
  `${String(results.length - failed)} built, ${String(failed)} failed · .cache/batch-report.md`,
);
if (failed) process.exitCode = 1;
