import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Restaurant, type FieldIssue, type Restaurant as RestaurantT } from '@rdsf/schema';
import { parseCsvRecords } from './csv.ts';
import { rowToRestaurant } from './csv-row.ts';
import { canonicalJson } from './json.ts';

export interface ImportOptions {
  csvPath: string;
  contentDir: string;
  /** Province/state codes to keep, or `all` (ADR-011). */
  provinces: string[] | 'all';
  includeChains: boolean;
  now: string;
}

export interface ImportReport {
  rows: number;
  filteredOut: number;
  created: string[];
  updated: string[];
  unchanged: string[];
  invalid: { slug: string; issues: FieldIssue[] }[];
  warnings: { slug: string; warnings: string[] }[];
}

// Written by JSON-LD enrichment (T015); the import keeps them once enrichment has run (ADR-019).
const ENRICHED_FIELDS = ['offers', 'cuisine', 'hours', 'deliveryArea', 'enrichedAt'] as const;

function readExisting(path: string): RestaurantT | undefined {
  if (!existsSync(path)) return undefined;
  const parsed = Restaurant.safeParse(JSON.parse(readFileSync(path, 'utf8')));
  return parsed.success ? parsed.data : undefined;
}

/** Same content, ignoring when it was imported and key order. */
const sameContent = (a: RestaurantT, b: RestaurantT): boolean =>
  canonicalJson({ ...a, importedAt: '' }) === canonicalJson({ ...b, importedAt: '' });

export function runImport(opts: ImportOptions): ImportReport {
  const report: ImportReport = {
    rows: 0,
    filteredOut: 0,
    created: [],
    updated: [],
    unchanged: [],
    invalid: [],
    warnings: [],
  };
  const records = parseCsvRecords(readFileSync(opts.csvPath, 'utf8'));
  report.rows = records.length;

  for (const row of records) {
    const inScope =
      (opts.includeChains || row['type'] === 'standalone') &&
      (opts.provinces === 'all' || opts.provinces.includes(row['province'] ?? ''));
    if (!inScope) {
      report.filteredOut++;
      continue;
    }

    const result = rowToRestaurant(row, opts.now);
    if (result.warnings.length)
      report.warnings.push({ slug: result.slug, warnings: result.warnings });
    if (!result.restaurant) {
      report.invalid.push({ slug: result.slug || '(no slug)', issues: result.issues });
      continue;
    }

    const dir = join(opts.contentDir, result.slug);
    const file = join(dir, 'restaurant.json');
    const existing = readExisting(file);
    let next: RestaurantT = result.restaurant;
    if (existing?.enrichedAt) {
      next = { ...next };
      for (const key of ENRICHED_FIELDS) Object.assign(next, { [key]: existing[key] });
    }

    if (existing && sameContent(existing, next)) {
      report.unchanged.push(result.slug);
      continue;
    }
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
    (existing ? report.updated : report.created).push(result.slug);
  }
  return report;
}

export function formatReport(report: ImportReport): string {
  const lines = [
    `# Import report`,
    '',
    `- CSV rows: ${String(report.rows)} (${String(report.filteredOut)} outside the selected scope)`,
    `- Created: ${String(report.created.length)} · Updated: ${String(report.updated.length)} · Unchanged: ${String(report.unchanged.length)}`,
    `- Invalid rows (skipped): ${String(report.invalid.length)}`,
    `- Rows with warnings (imported): ${String(report.warnings.length)}`,
  ];
  if (report.invalid.length) {
    lines.push('', '## Invalid rows', '');
    for (const { slug, issues } of report.invalid) {
      for (const i of issues)
        lines.push(`- \`${slug}\` · \`${i.field || '(root)'}\`: ${i.message}`);
    }
  }
  if (report.warnings.length) {
    lines.push('', '## Warnings', '');
    for (const { slug, warnings } of report.warnings)
      lines.push(`- \`${slug}\`: ${warnings.join('; ')}`);
  }
  return `${lines.join('\n')}\n`;
}
