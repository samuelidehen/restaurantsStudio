// pnpm qa [slug…] [--runs N] [--no-lighthouse] (T062): for every demo (default: each with a
// deploy.json), runs the demo-safety + axe + order smoke e2e and Lighthouse CI budgets
// (constitution §5) against its build in dist/. Exits non-zero on any failure or budget miss.
// Lowest scores per demo go to .cache/qa-report.md.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { buildDemo, CONTENT, DIST } from './lib/build.ts';
import { qaTable, worstScores, type LhciRun, type QaRow } from './lib/qa.ts';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    runs: { type: 'string', default: '3' },
    'no-lighthouse': { type: 'boolean', default: false },
  },
});
const slugs = positionals.length
  ? positionals
  : readdirSync(CONTENT).filter((s) => existsSync(join(CONTENT, s, 'deploy.json')));

const token = (slug: string) =>
  (JSON.parse(readFileSync(join(CONTENT, slug, 'deploy.json'), 'utf8')) as { token: string }).token;

const rows: QaRow[] = [];
for (const slug of slugs) {
  console.log(`\n▶ ${slug}`);
  if (!existsSync(join(DIST, `${slug}-${token(slug)}`, 'fr', 'index.html'))) {
    const built = await buildDemo(slug);
    if (!built.ok) {
      rows.push({ slug, e2e: 'build failed', lighthouse: 'skipped' });
      continue;
    }
  }
  const env = { ...process.env, E2E_SLUG: slug, LHCI_RUNS: values.runs };
  const e2e = spawnSync(
    'pnpm',
    [
      'exec',
      'playwright',
      'test',
      'tests/e2e/demo-safety.spec.ts',
      'tests/e2e/smoke.spec.ts',
      '--reporter=line',
    ],
    { env, encoding: 'utf8' },
  );
  const summary = /(\d+) passed/.exec(e2e.stdout)?.[1];
  const failedCount = /(\d+) failed/.exec(e2e.stdout)?.[1];
  const e2eCell = e2e.status === 0 ? `✅ ${summary ?? '?'}` : `❌ ${failedCount ?? '?'} failed`;
  if (e2e.status !== 0)
    console.error(
      e2e.stdout
        .split('\n')
        .filter((l) => /✘|Error/.test(l))
        .slice(0, 10)
        .join('\n'),
    );

  let lighthouse: QaRow['lighthouse'] = 'skipped';
  let scores: QaRow['scores'];
  if (!values['no-lighthouse']) {
    rmSync('.lighthouseci', { recursive: true, force: true });
    const lh = spawnSync('pnpm', ['exec', 'lhci', 'autorun'], { env, encoding: 'utf8' });
    lighthouse = lh.status === 0 ? 'pass' : 'fail';
    if (lh.status !== 0)
      console.error(
        (lh.stdout + lh.stderr)
          .split('\n')
          .filter((l) => /✘|failure|expected/i.test(l))
          .slice(0, 10)
          .join('\n'),
      );
    const manifest = '.lighthouseci/reports/manifest.json';
    if (existsSync(manifest))
      scores = worstScores(JSON.parse(readFileSync(manifest, 'utf8')) as LhciRun[]);
  }
  rows.push({ slug, e2e: e2eCell, lighthouse, ...(scores && { scores }) });
  console.log(`  e2e ${e2eCell} · Lighthouse ${lighthouse}`);
}

const table = qaTable(rows);
console.log(`\n${table}\n`);
mkdirSync('.cache', { recursive: true });
writeFileSync('.cache/qa-report.md', `# pnpm qa ${new Date().toISOString()}\n\n${table}\n`);
const bad = rows.filter((r) => !r.e2e.startsWith('✅') || r.lighthouse === 'fail');
console.log(
  bad.length
    ? `✗ ${String(bad.length)} demo(s) failed QA`
    : `✓ QA green for ${String(rows.length)} demo(s)`,
);
if (bad.length) process.exitCode = 1;
