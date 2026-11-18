// Builds the static "empty demo" CI fixture into dist/ (plan §12).
// Replaced by the real Astro fixture build in T020.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';

const DIST = 'dist';

rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
cpSync('tests/fixtures/empty-demo', `${DIST}/empty-demo`, { recursive: true });

// Demo safety (constitution §2.1, plan §8): noindex header on every path, crawlers disallowed.
writeFileSync(`${DIST}/_headers`, '/*\n  X-Robots-Tag: noindex, nofollow\n');
writeFileSync(`${DIST}/robots.txt`, 'User-agent: *\nDisallow: /\n');

console.log(`Built fixture → ${DIST}/empty-demo/`);
