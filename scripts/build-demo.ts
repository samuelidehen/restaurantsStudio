// pnpm demo:build <slug…>  → dist/<slug>-<token>/ (plan §8). SITE_MODE defaults to demo (ADR-012).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { ensureDeployToken } from './lib/deploy-token.ts';

const CONTENT = resolve('content/restaurants');
const DIST = resolve('dist');

const { positionals: slugs } = parseArgs({ allowPositionals: true });
if (slugs.length === 0) {
  console.error('Usage: pnpm demo:build <slug…>');
  process.exit(1);
}
const mode = process.env['SITE_MODE'] === 'production' ? 'production' : 'demo';

mkdirSync(DIST, { recursive: true });
for (const slug of slugs) {
  if (!existsSync(resolve(CONTENT, slug, 'menu.json'))) {
    console.error(
      `✗ ${slug}: no menu.json. Run pnpm data:fetch ${slug} && pnpm data:parse ${slug}`,
    );
    process.exitCode = 1;
    continue;
  }
  const dir = `${slug}-${ensureDeployToken(CONTENT, slug)}`;
  execFileSync('pnpm', ['--filter', '@rdsf/site', 'exec', 'astro', 'build'], {
    stdio: 'inherit',
    env: {
      ...process.env,
      SLUG: slug,
      SITE_MODE: mode,
      CONTENT_DIR: CONTENT,
      DEMO_BASE: `/${dir}/`,
      DEMO_OUT: resolve(DIST, dir),
    },
  });
  console.log(`✓ ${slug} → dist/${dir}/`);
}

if (mode === 'demo') {
  // Demo safety (constitution §2.1): noindex header on every path, crawlers disallowed, no sitemap.
  writeFileSync(resolve(DIST, '_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n');
  writeFileSync(resolve(DIST, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
}
