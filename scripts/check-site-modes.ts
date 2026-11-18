// pnpm test:modes → builds one restaurant as a demo and in production mode and checks what differs
// (US-6 AC4, ADR-012, T036): the banner and noindex exist only in the demo; canonical, hreflang and
// absolute JSON-LD URLs exist only in production. Slow (two builds), so it runs in CI, not `pnpm test`.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const SLUG = process.argv[2] ?? 'ozias-pizza';
const DOMAIN = 'https://example-restaurant.ca';
const out = mkdtempSync(join(tmpdir(), 'rdsf-modes-'));

function build(mode: 'demo' | 'production'): (page: string) => string {
  const dir = join(out, mode);
  execFileSync('pnpm', ['--filter', '@rdsf/site', 'exec', 'astro', 'build'], {
    stdio: 'ignore',
    env: {
      ...process.env,
      SLUG,
      CONTENT_DIR: resolve('content/restaurants'),
      DEMO_BASE: '/',
      DEMO_OUT: dir,
      SITE_MODE: mode,
      // Set in both: a demo must ignore it.
      SITE_URL: DOMAIN,
    },
  });
  return (page) => readFileSync(join(dir, page, 'index.html'), 'utf8');
}

const checks: [string, () => void][] = [];
const check = (name: string, fn: () => void) => checks.push([name, fn]);

try {
  const demo = build('demo');
  const prod = build('production');
  for (const page of ['fr', 'en', 'fr/menu', 'en/checkout']) {
    check(`demo ${page}: banner and noindex, no canonical even with SITE_URL set`, () => {
      const html = demo(page);
      assert.match(html, /data-testid="demo-banner"/);
      assert.match(html, /<meta name="robots" content="noindex,nofollow"/);
      assert.doesNotMatch(html, /rel="canonical"/);
    });
    check(`production ${page}: no banner, no noindex; canonical + hreflang on the domain`, () => {
      const html = prod(page);
      assert.doesNotMatch(html, /demo-banner/);
      assert.doesNotMatch(html, /noindex/);
      assert.match(html, new RegExp(`<link rel="canonical" href="${DOMAIN}/${page}/"`));
      assert.match(html, new RegExp(`hreflang="fr-CA" href="${DOMAIN}/fr/`));
      assert.match(html, new RegExp(`hreflang="en-CA" href="${DOMAIN}/en/`));
    });
  }
  check('production JSON-LD carries absolute URLs; demo JSON-LD has none', () => {
    assert.match(prod('fr'), new RegExp(`"@id":"${DOMAIN}/fr/#restaurant"`));
    assert.doesNotMatch(demo('fr'), /"@id"/);
  });
  check('og:image is absolute on the client domain in production', () => {
    assert.match(prod('fr'), new RegExp(`<meta property="og:image" content="${DOMAIN}/fr/og.png"`));
    assert.match(prod('fr'), new RegExp(`<meta property="og:url" content="${DOMAIN}/fr/"`));
  });
  check('production without SITE_URL fails the build', () => {
    assert.throws(() =>
      execFileSync('pnpm', ['--filter', '@rdsf/site', 'exec', 'astro', 'build'], {
        stdio: 'ignore',
        env: {
          ...process.env,
          SLUG,
          SITE_MODE: 'production',
          SITE_URL: '',
          DEMO_OUT: join(out, 'nourl'),
        },
      }),
    );
  });

  let failed = 0;
  for (const [name, fn] of checks) {
    try {
      fn();
      console.log(`✓ ${name}`);
    } catch (err) {
      failed++;
      console.error(
        `✗ ${name}\n  ${err instanceof Error ? (err.message.split('\n')[0] ?? '') : String(err)}`,
      );
    }
  }
  if (failed) process.exitCode = 1;
} finally {
  rmSync(out, { recursive: true, force: true });
}
