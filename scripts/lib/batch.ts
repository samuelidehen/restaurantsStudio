// Restaurant selection and the summary table for demo:batch (T060). Pure, so it's unit-tested.
import { mainCuisine } from '../../site/src/lib/template.ts';

export interface BatchFilter {
  city?: string | undefined;
  cuisine?: string | undefined;
  type?: string | undefined;
  limit?: number | undefined;
}

export interface Candidate {
  slug: string;
  name: string;
  city: string;
  cuisine: string[];
  type: string;
}

const same = (a: string, b: string) => a.localeCompare(b, 'fr', { sensitivity: 'base' }) === 0;

/**
 * Restaurants matching every filter, in slug order. City and type compare ignoring case and
 * accents ("montreal" = "Montréal"). Cuisine is the main cuisine: the name when it says, else the
 * strongest tag; restaurants not parsed yet have no tags, so only their name can match.
 */
export function selectBatch(all: Candidate[], f: BatchFilter): Candidate[] {
  const picked = all
    .filter((r) => !f.city || same(r.city, f.city))
    .filter((r) => !f.type || same(r.type, f.type))
    .filter((r) => !f.cuisine || mainCuisine(r) === f.cuisine.toLowerCase())
    .sort((a, b) => a.slug.localeCompare(b.slug));
  return f.limit ? picked.slice(0, f.limit) : picked;
}

export interface BatchRow {
  slug: string;
  name: string;
  items: number | undefined;
  flagged: number | undefined;
  status: string;
  seconds: number | undefined;
  path: string | undefined;
}

/** A Markdown table, readable in the terminal and in .cache/batch-report.md. */
export function batchTable(rows: BatchRow[]): string {
  const head =
    '| Restaurant | Items | To review | Build | Time | Path |\n|---|---:|---:|---|---:|---|';
  const n = (v: number | undefined) => (v === undefined ? '—' : String(v));
  return [
    head,
    ...rows.map(
      (r) =>
        `| ${r.name} (${r.slug}) | ${n(r.items)} | ${n(r.flagged)} | ${r.status} | ${r.seconds === undefined ? '—' : `${r.seconds.toFixed(1)} s`} | ${r.path ?? '—'} |`,
    ),
  ].join('\n');
}
