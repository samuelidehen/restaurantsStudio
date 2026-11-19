// pnpm status (T054): the progress snapshot from docs/status/progress.md and the leads pipeline.
import { existsSync, readFileSync } from 'node:fs';
import { leadSummary, parseLeads, today } from '../packages/pitch/src/index.ts';

const progress = readFileSync('docs/status/progress.md', 'utf8');
const pick = (label: string) => new RegExp(`\\*\\*${label}:\\*\\* (.*)`).exec(progress)?.[1] ?? '?';
console.log(`Phase: ${pick('Current phase')}\nNext gate: ${pick('Next gate')}\n`);
const snapshot = /## Snapshot\n([\s\S]*?)\n\n/.exec(progress)?.[1];
if (snapshot) console.log(`${snapshot}\n`);

const rows = existsSync('data/leads.csv') ? parseLeads(readFileSync('data/leads.csv', 'utf8')) : [];
const { counts, stale } = leadSummary(rows, today());
console.log(
  `Leads (${String(rows.length)}): ${counts.map(([s, n]) => `${s} ${String(n)}`).join(' · ')}`,
);
for (const r of stale)
  console.log(`  ⏰ ${r.name} (${r.city}): ${r.status} since ${r.lastTouch ?? '?'}, follow up`);
