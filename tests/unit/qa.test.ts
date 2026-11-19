import { describe, expect, it } from 'vitest';
import { qaTable, worstScores } from '../../scripts/lib/qa.ts';

const run = (url: string, rep: boolean, perf: number) => ({
  url,
  isRepresentativeRun: rep,
  summary: { performance: perf, accessibility: 1, 'best-practices': 1, seo: 0.92 },
});

describe('pnpm qa scorecard (T062)', () => {
  it('reports the lowest representative score per category', () => {
    expect(
      worstScores([run('/fr/', true, 0.99), run('/fr/', false, 0.5), run('/fr/menu/', true, 0.96)]),
    ).toEqual({ performance: 96, accessibility: 100, bestPractices: 100, seo: 92 });
    expect(worstScores([])).toBeUndefined();
  });

  it('renders one row per demo', () => {
    const table = qaTable([
      {
        slug: 'ozias-pizza',
        e2e: '✅ 40',
        lighthouse: 'pass',
        scores: { performance: 99, accessibility: 100, bestPractices: 100, seo: 100 },
      },
      { slug: 'broken', e2e: 'build failed', lighthouse: 'skipped' },
    ]);
    expect(table).toContain('| ozias-pizza | ✅ 40 | ✅ | 99 | 100 | 100 | 100 |');
    expect(table).toContain('| broken | build failed | — | — | — | — | — |');
  });
});
