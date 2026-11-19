// pnpm pitch <slug…> [--no-audit] [--no-lighthouse] → pitch-kit/<slug>/ (US-7):
//   screens/     screenshots of the built demo (T050)
//   audit.json   the restaurant's current site next to the demo (T051)
// Build the demos first: pnpm demo:build <slug…>.
import { chromium } from '@playwright/test';
import { Audit } from '@rdsf/schema';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import {
  analyzeHtml,
  captureScreens,
  checkSite,
  findCurrentSite,
  lighthouseScores,
} from '../packages/pitch/src/index.ts';
import { loadSiteData } from '../site/src/lib/data.ts';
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

const server = await serveDist(DIST, PORT);
const browser = await chromium.launch();
try {
  for (const slug of positionals) {
    const out = join(OUT, slug, 'screens');
    mkdirSync(out, { recursive: true });
    const files = await captureScreens(browser, `${server.origin}/${demoDir(slug)}/`, out);
    console.log(`✓ ${slug}: ${String(files.length)} screenshots → ${relative('.', out)}/`);
    if (!values['no-audit']) await audit(slug, `${server.origin}/${demoDir(slug)}/`);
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
