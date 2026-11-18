import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AssetsManifest } from '@rdsf/schema';
import { MenuFetcher, type FetchFn } from './fetch-menu.ts';
import { fetchLogo, logoUrl, upsertAsset } from './logos.ts';

const ozias = readFileSync('tests/fixtures/menus/ozias-pizza.fr.html', 'utf8');
const instantClock = { now: () => 0, sleep: () => Promise.resolve() };

describe('logos', () => {
  it('reads the JSON-LD image URL', () => {
    expect(logoUrl(ozias)).toBe(
      'https://cdn.restomenu.com/web/img/place/394/8891f05211e2de6d0f27c964d3b47018.png',
    );
    expect(logoUrl('<html></html>')).toBeUndefined();
  });

  it('downloads once and records provenance, idempotently', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'rdsf-logo-'));
    let requests = 0;
    const fetchFn: FetchFn = (url) => {
      requests++;
      return Promise.resolve(
        url.endsWith('/robots.txt')
          ? new Response('', { status: 403 })
          : new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/png' } }),
      );
    };
    const fetcher = new MenuFetcher({
      cacheDir: join(dir, '.cache'),
      clock: instantClock,
      fetchFn,
    });
    const first = await fetchLogo(fetcher, dir, 'ozias-pizza', ozias, '2026-11-18T20:00:00Z');
    const second = await fetchLogo(fetcher, dir, 'ozias-pizza', ozias, '2026-11-19T20:00:00Z');
    expect([first.status, second.status]).toEqual(['fetched', 'cached']);
    expect(requests).toBe(2);

    const manifest = AssetsManifest.parse(
      JSON.parse(readFileSync(join(dir, 'ozias-pizza', 'assets', 'assets.json'), 'utf8')),
    );
    expect(manifest.assets).toEqual([
      expect.objectContaining({
        file: 'logo.png',
        kind: 'logo',
        licence: 'owner-licensed',
        fetchedAt: '2026-11-18T20:00:00Z',
      }),
    ]);
  });

  it('upsertAsset replaces an entry with the same file and keeps others', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'rdsf-manifest-')), 'assets.json');
    const entry = {
      kind: 'logo' as const,
      origin: 'stock' as const,
      source: 'x',
      licence: 'stock-licensed' as const,
      fetchedAt: '2026-11-18T00:00:00Z',
    };
    upsertAsset(file, { ...entry, file: 'hero.jpg', kind: 'hero' }, 's');
    upsertAsset(file, { ...entry, file: 'logo.png' }, 's');
    upsertAsset(file, { ...entry, file: 'logo.png', source: 'y' }, 's');
    const { assets } = AssetsManifest.parse(JSON.parse(readFileSync(file, 'utf8')));
    expect(assets.map((a) => [a.file, a.source])).toEqual([
      ['hero.jpg', 'x'],
      ['logo.png', 'y'],
    ]);
  });
});
