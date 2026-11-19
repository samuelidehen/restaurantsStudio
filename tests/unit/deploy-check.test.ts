import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { deployProblems } from '../../scripts/lib/deploy-check.ts';

const ORIGIN = 'https://haven-demos.pages.dev';
const page = (og = `${ORIGIN}/x-abcdefgh/fr/og.png`) =>
  `<html><head><meta name="robots" content="noindex,nofollow"><meta property="og:image" content="${og}"></head></html>`;
let dir = '';
const put = (path: string, text: string) => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), text);
};
const safeDist = () => {
  dir = mkdtempSync(join(tmpdir(), 'rdsf-deploy-'));
  put('_headers', '/*\n  X-Robots-Tag: noindex, nofollow\n');
  put('robots.txt', 'User-agent: *\nDisallow: /\n');
  put('x-abcdefgh/fr/index.html', page());
  put('gallery/index.html', '<meta name="robots" content="noindex,nofollow">');
};
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('deploy guards (T061)', () => {
  it('passes a safe dist/', () => {
    safeDist();
    expect(deployProblems(dir, ORIGIN)).toEqual([]);
  });

  it('blocks missing noindex, open robots.txt, sitemaps and local og:image', () => {
    safeDist();
    put('_headers', '');
    put('robots.txt', 'User-agent: *\nAllow: /\n');
    put('sitemap-index.xml', '<urlset/>');
    put('y-abcdefgh/fr/index.html', '<html></html>');
    put('x-abcdefgh/en/index.html', page('/x-abcdefgh/en/og.png'));
    expect(deployProblems(dir, ORIGIN)).toEqual([
      '_headers does not set X-Robots-Tag: noindex on /*',
      'robots.txt does not disallow everything',
      'sitemap-index.xml: sitemaps are not allowed on demos',
      `x-abcdefgh/en/index.html: og:image /x-abcdefgh/en/og.png is not on ${ORIGIN} (build with DEMO_ORIGIN)`,
      'y-abcdefgh/fr/index.html: no noindex meta',
    ]);
  });

  it('requires the gallery', () => {
    safeDist();
    rmSync(join(dir, 'gallery'), { recursive: true });
    expect(deployProblems(dir, ORIGIN)).toEqual([
      'gallery/index.html is missing (pnpm demo:gallery)',
    ]);
  });
});
