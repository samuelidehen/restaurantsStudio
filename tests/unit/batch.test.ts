import { describe, expect, it } from 'vitest';
import { batchTable, selectBatch, type Candidate } from '../../scripts/lib/batch.ts';
import { pool } from '../../scripts/lib/build.ts';

const r = (
  slug: string,
  name: string,
  city: string,
  cuisine: string[] = [],
  type = 'standalone',
): Candidate => ({
  slug,
  name,
  city,
  cuisine,
  type,
});
const all = [
  r('ozias-pizza', 'Ozias Pizza', 'Otterburn Park', ['pizza']),
  r('mirano-pizza', 'Mirano Pizza', 'Montréal', ['pizza']),
  r('dominic-sous-marins', 'Dominic Sous-Marins', 'Montréal', ['pizza', 'subs']),
  r('taj', 'Taj', 'Laval', ['indian']),
  r('chain', 'Chain Pizza', 'Montréal', ['pizza'], 'multi-location'),
];

describe('demo:batch selection (T060)', () => {
  it('filters by city ignoring case and accents, in slug order', () => {
    expect(selectBatch(all, { city: 'montreal' }).map((c) => c.slug)).toEqual([
      'chain',
      'dominic-sous-marins',
      'mirano-pizza',
    ]);
  });

  it('filters by main cuisine and type, then limits', () => {
    expect(selectBatch(all, { cuisine: 'pizza', type: 'standalone' }).map((c) => c.slug)).toEqual([
      'mirano-pizza',
      'ozias-pizza',
    ]);
    expect(selectBatch(all, { cuisine: 'subs' }).map((c) => c.slug)).toEqual([
      'dominic-sous-marins',
    ]);
    expect(selectBatch(all, { limit: 2 })).toHaveLength(2);
    expect(selectBatch(all, { city: 'Québec' })).toEqual([]);
  });

  it('summarizes builds in a table', () => {
    const table = batchTable([
      {
        slug: 'ozias-pizza',
        name: 'Ozias Pizza',
        items: 170,
        flagged: 32,
        status: 'ok',
        seconds: 3.04,
        path: 'dist/ozias-pizza-kxaegvhf/',
      },
      {
        slug: 'taj',
        name: 'Taj',
        items: undefined,
        flagged: undefined,
        status: 'failed: no menu.json',
        seconds: undefined,
        path: undefined,
      },
    ]);
    expect(table).toContain(
      '| Ozias Pizza (ozias-pizza) | 170 | 32 | ok | 3.0 s | dist/ozias-pizza-kxaegvhf/ |',
    );
    expect(table).toContain('| Taj (taj) | — | — | failed: no menu.json | — | — |');
  });
});

describe('pool', () => {
  it('runs at most `jobs` at once, keeps order, and gives each task its worker', async () => {
    let running = 0;
    let peak = 0;
    const workers = new Set<number>();
    const out = await pool([5, 1, 4, 2, 3], 2, async (n, w) => {
      workers.add(w);
      peak = Math.max(peak, ++running);
      await new Promise((res) => setTimeout(res, n));
      running--;
      return n * 10;
    });
    expect(out).toEqual([50, 10, 40, 20, 30]);
    expect(peak).toBe(2);
    expect([...workers].sort()).toEqual([0, 1]);
  });
});
