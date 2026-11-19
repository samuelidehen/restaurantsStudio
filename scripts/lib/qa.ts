// The QA scorecard (T062): Lighthouse's representative runs per page, summarized per demo.
export interface LhciRun {
  url: string;
  isRepresentativeRun: boolean;
  summary: Record<string, number>;
}

export interface QaRow {
  slug: string;
  e2e: string;
  lighthouse: 'pass' | 'fail' | 'skipped';
  /** Lowest score across the demo's pages, 0–100. */
  scores?: { performance: number; accessibility: number; bestPractices: number; seo: number };
}

/** The lowest representative score per category across all pages, as 0–100. */
export function worstScores(runs: LhciRun[]): QaRow['scores'] {
  const rep = runs.filter((r) => r.isRepresentativeRun);
  if (!rep.length) return undefined;
  const min = (k: string) => Math.round(Math.min(...rep.map((r) => r.summary[k] ?? 0)) * 100);
  return {
    performance: min('performance'),
    accessibility: min('accessibility'),
    bestPractices: min('best-practices'),
    seo: min('seo'),
  };
}

export function qaTable(rows: QaRow[]): string {
  const s = (r: QaRow) =>
    r.scores
      ? [r.scores.performance, r.scores.accessibility, r.scores.bestPractices, r.scores.seo].join(
          ' | ',
        )
      : '— | — | — | —';
  return [
    '| Demo | e2e | Lighthouse budgets | Perf | A11y | BP | SEO |',
    '|---|---|---|---:|---:|---:|---:|',
    ...rows.map(
      (r) =>
        `| ${r.slug} | ${r.e2e} | ${r.lighthouse === 'pass' ? '✅' : r.lighthouse === 'fail' ? '❌' : '—'} | ${s(r)} |`,
    ),
  ].join('\n');
}
