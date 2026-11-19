// pnpm demo:build <slug…>  → dist/<slug>-<token>/ (plan §8). SITE_MODE defaults to demo (ADR-012).
import { parseArgs } from 'node:util';
import { buildDemo, siteMode, writeDemoGuards } from './lib/build.ts';

const { positionals: slugs } = parseArgs({ allowPositionals: true });
if (slugs.length === 0) {
  console.error('Usage: pnpm demo:build <slug…>');
  process.exit(1);
}

for (const slug of slugs) {
  const r = await buildDemo(slug, { echo: true });
  if (r.ok) console.log(`✓ ${slug} → dist/${r.dir ?? ''}/`);
  else {
    console.error(`✗ ${slug}: ${r.log}`);
    process.exitCode = 1;
  }
}
if (siteMode() === 'demo') writeDemoGuards();
