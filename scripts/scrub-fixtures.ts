// Scrubs saved menu fixtures in place: `pnpm fixtures:scrub`.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { findSecrets, scrub } from './lib/scrub.ts';

const DIR = 'tests/fixtures/menus';

for (const file of readdirSync(DIR).filter((f) => f.endsWith('.html'))) {
  const path = join(DIR, file);
  const before = readFileSync(path, 'utf8');
  const after = scrub(before);
  if (after !== before) writeFileSync(path, after);
  const left = findSecrets(after);
  if (left.length) throw new Error(`${file}: still contains ${left.join(', ')}`);
  console.log(`${file}: ${after === before ? 'clean' : 'scrubbed'}`);
}
