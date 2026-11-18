// pnpm dev <slug>  → Astro dev server for one restaurant at http://localhost:4321/
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const slug = process.argv[2];
if (!slug) {
  console.error('Usage: pnpm dev <slug>');
  process.exit(1);
}
execFileSync('pnpm', ['--filter', '@rdsf/site', 'exec', 'astro', 'dev'], {
  stdio: 'inherit',
  env: { ...process.env, SLUG: slug, CONTENT_DIR: resolve('content/restaurants') },
});
