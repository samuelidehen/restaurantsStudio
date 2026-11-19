// pnpm demos:deploy [--skip-build] (T061, ADR-007/026): builds every demo that has a deploy token,
// with link previews on the public host, plus the private gallery; checks the demo-safety guards;
// then uploads dist/ to Cloudflare Pages. Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID
// (from .env locally, from repository secrets in CI).
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { CONTENT, DIST } from './lib/build.ts';
import { deployProblems } from './lib/deploy-check.ts';

try {
  process.loadEnvFile('.env');
} catch {
  // CI passes the variables directly.
}
const { values } = parseArgs({ options: { 'skip-build': { type: 'boolean', default: false } } });
const ORIGIN = process.env['DEMO_ORIGIN'] ?? 'https://haven-demos.pages.dev';
const PROJECT = process.env['PAGES_PROJECT'] ?? 'haven-demos';
for (const key of ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID'])
  if (!process.env[key]) {
    console.error(`${key} is not set (see .env.example and docs/deploy.md).`);
    process.exit(1);
  }
if (process.env['SITE_MODE'] === 'production') {
  console.error('demos:deploy publishes demos only; SITE_MODE=production is not allowed here.');
  process.exit(1);
}

const run = (args: string[], env: Record<string, string> = {}) =>
  execFileSync('pnpm', args, { stdio: 'inherit', env: { ...process.env, ...env } });

if (!values['skip-build']) {
  const slugs = readdirSync(CONTENT).filter((s) => existsSync(join(CONTENT, s, 'deploy.json')));
  // A clean dist/: only the demos built now (and the gallery) are published.
  rmSync(DIST, { recursive: true, force: true });
  // Only reviewed, committed content is published: no fetching or re-parsing at deploy time.
  run(['-s', 'demo:batch', '--build-only', ...slugs], { DEMO_ORIGIN: ORIGIN, SITE_MODE: 'demo' });
  run(['-s', 'demo:gallery']);
}

const problems = deployProblems(DIST, ORIGIN);
if (problems.length) {
  console.error(`✗ Not deploying:\n  ${problems.slice(0, 20).join('\n  ')}`);
  process.exit(1);
}
console.log(`✓ Demo-safety checks passed. Deploying dist/ to ${PROJECT}…`);
run([
  'exec',
  'wrangler',
  'pages',
  'deploy',
  DIST,
  '--project-name',
  PROJECT,
  '--branch',
  'main',
  '--commit-dirty=true',
]);
console.log(`✓ Deployed: ${ORIGIN}/  (gallery: ${ORIGIN}/gallery/, behind Cloudflare Access)`);
