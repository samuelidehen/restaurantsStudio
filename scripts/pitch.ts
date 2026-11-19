// pnpm pitch <slug…> → pitch-kit/<slug>/ (US-7): screenshots of the built demo (T050).
// Build the demos first: pnpm demo:build <slug…>.
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { captureScreens } from '../packages/pitch/src/index.ts';
import { serveDist } from './lib/serve.ts';

const { positionals } = parseArgs({ allowPositionals: true });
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
  }
} finally {
  await browser.close();
  server.stop();
}
