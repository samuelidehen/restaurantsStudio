// pnpm lead <slug> <status> ["note"] [--contact "Name, 514 555-0100"] (T054): updates data/leads.csv.
// Status: not-contacted | demo-built | pitched | follow-up | won | lost.
import { LeadStatus } from '@rdsf/schema';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { parseLeads, serializeLeads, today, updateLead } from '../packages/pitch/src/index.ts';
import { loadSiteData } from '../site/src/lib/data.ts';

const FILE = 'data/leads.csv';
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { contact: { type: 'string' } },
});
const [slug, status, note] = positionals;
if (!slug || !status || !LeadStatus.safeParse(status).success) {
  console.error(
    `Usage: pnpm lead <slug> <${LeadStatus.options.join('|')}> ["note"] [--contact "…"]`,
  );
  process.exit(1);
}
const { restaurant } = loadSiteData(slug, 'content/restaurants');
const rows = existsSync(FILE) ? parseLeads(readFileSync(FILE, 'utf8')) : [];
const next = updateLead(
  rows,
  {
    slug,
    name: restaurant.name,
    city: restaurant.address.city,
    status,
    ...(note && { note }),
    ...(values.contact && { contact: values.contact }),
  },
  today(),
);
writeFileSync(FILE, serializeLeads(next));
console.log(`✓ ${restaurant.name}: ${status}${note ? ` · “${note}”` : ''}`);
