// Leads tracker (T054, US-7 AC4): data/leads.csv, one row per restaurant, moved along
// not-contacted → demo-built → pitched → follow-up → won/lost by `pnpm lead`.
import { parseCsvRecords } from '@rdsf/ingest';
import { Lead, LeadStatus } from '@rdsf/schema';

export const LEAD_COLUMNS = [
  'slug',
  'name',
  'city',
  'status',
  'contact',
  'last_touch',
  'notes',
] as const;

export type LeadRow = Lead & { name: string; city: string };

export function parseLeads(csv: string): LeadRow[] {
  return parseCsvRecords(csv).map((r) => ({
    ...Lead.parse({
      slug: r['slug'],
      status: r['status'],
      ...(r['contact'] && { contact: r['contact'] }),
      ...(r['last_touch'] && { lastTouch: r['last_touch'] }),
      ...(r['notes'] && { notes: r['notes'] }),
    }),
    name: r['name'] ?? '',
    city: r['city'] ?? '',
  }));
}

const field = (v: string | undefined): string =>
  v && /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : (v ?? '');

export function serializeLeads(rows: LeadRow[]): string {
  const lines = [...rows]
    .sort((a, b) => a.slug.localeCompare(b.slug))
    .map((r) =>
      [r.slug, r.name, r.city, r.status, r.contact, r.lastTouch, r.notes].map(field).join(','),
    );
  return `${[LEAD_COLUMNS.join(','), ...lines].join('\n')}\n`;
}

/** Today in Montréal, YYYY-MM-DD (constitution: America/Toronto). */
export const today = (now = new Date()): string =>
  now.toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

/**
 * Sets a restaurant's status (adding its row if new). A note is appended to the existing notes,
 * dated, so the history of the pitch stays readable in one cell.
 */
export function updateLead(
  rows: LeadRow[],
  update: {
    slug: string;
    name: string;
    city: string;
    status: string;
    note?: string;
    contact?: string;
  },
  date: string,
): LeadRow[] {
  const status = LeadStatus.parse(update.status);
  const existing = rows.find((r) => r.slug === update.slug);
  const notes = [existing?.notes, update.note && `${date}: ${update.note}`]
    .filter(Boolean)
    .join(' | ');
  const contact = update.contact ?? existing?.contact;
  const row: LeadRow = {
    ...Lead.parse({
      slug: update.slug,
      status,
      lastTouch: date,
      ...(contact && { contact }),
      ...(notes && { notes }),
    }),
    name: update.name,
    city: update.city,
  };
  return [...rows.filter((r) => r.slug !== update.slug), row];
}

/** Counts per status in pipeline order, and follow-ups not touched for `staleDays` days. */
export function leadSummary(
  rows: LeadRow[],
  date: string,
  staleDays = 7,
): { counts: [LeadStatus, number][]; stale: LeadRow[] } {
  const counts = LeadStatus.options.map(
    (s) => [s, rows.filter((r) => r.status === s).length] as [LeadStatus, number],
  );
  const days = (d: string) => (Date.parse(date) - Date.parse(d)) / 86_400_000;
  const stale = rows.filter(
    (r) =>
      ['pitched', 'follow-up'].includes(r.status) && r.lastTouch && days(r.lastTouch) >= staleDays,
  );
  return { counts, stale };
}
