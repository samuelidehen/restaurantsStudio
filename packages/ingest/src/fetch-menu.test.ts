import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { MenuFetcher, USER_AGENT, cacheFile, type FetchFn } from './fetch-menu.ts';
import { RateLimiter, type Clock } from './rate-limit.ts';
import { robotsAllows } from './robots.ts';

/** A clock whose sleep() advances time instantly and records each wait. */
function fakeClock(): Clock & { sleeps: number[] } {
  let t = 1_000_000;
  const sleeps: number[] = [];
  return {
    sleeps,
    now: () => t,
    sleep: (ms) => {
      sleeps.push(ms);
      t += ms;
      return Promise.resolve();
    },
  };
}

const MENU_HTML =
  '<html><div class="col-md-4 menu-item" data-section="1" data-item="2"></div></html>';

describe('RateLimiter', () => {
  it('starts tasks one at a time, at least the interval apart', async () => {
    const clock = fakeClock();
    const limiter = new RateLimiter(1000, clock);
    const starts: number[] = [];
    await Promise.all(
      [1, 2, 3].map(() => limiter.run(() => Promise.resolve(starts.push(clock.now())))),
    );
    expect(starts[1]! - starts[0]!).toBeGreaterThanOrEqual(1000);
    expect(starts[2]! - starts[1]!).toBeGreaterThanOrEqual(1000);
  });

  it('keeps going after a task fails', async () => {
    const limiter = new RateLimiter(1000, fakeClock());
    await expect(limiter.run(() => Promise.reject(new Error('boom')))).rejects.toThrow('boom');
    await expect(limiter.run(() => Promise.resolve('ok'))).resolves.toBe('ok');
  });
});

describe('robotsAllows', () => {
  it('allows everything for an empty Disallow (the real file)', () => {
    expect(robotsAllows('User-agent: *\nDisallow:\n', '/fr/ozias-pizza/menu')).toBe(true);
  });

  it('applies the * group, longest match first', () => {
    const txt =
      'User-agent: Googlebot\nDisallow: /\n\nUser-agent: *\nDisallow: /fr/\nAllow: /fr/public/\n';
    expect(robotsAllows(txt, '/fr/ozias-pizza/menu')).toBe(false);
    expect(robotsAllows(txt, '/fr/public/menu')).toBe(true);
    expect(robotsAllows(txt, '/en/ozias-pizza/menu')).toBe(true);
  });
});

describe('MenuFetcher', () => {
  let cacheDir: string;
  let clock: ReturnType<typeof fakeClock>;
  let calls: { url: string; ua: string | undefined }[];

  /** Serves robots.txt plus the given responses for menu URLs, in order. */
  const server =
    (menuResponses: (() => Response)[], robots = 'User-agent: *\nDisallow:\n'): FetchFn =>
    (url, init) => {
      calls.push({ url, ua: init.headers['User-Agent'] });
      if (url.endsWith('/robots.txt')) return Promise.resolve(new Response(robots));
      const next = menuResponses.shift();
      return next ? Promise.resolve(next()) : Promise.reject(new Error('unexpected request'));
    };
  const ok = () => new Response(MENU_HTML, { status: 200 });

  beforeEach(() => {
    cacheDir = mkdtempSync(join(tmpdir(), 'rdsf-fetch-'));
    clock = fakeClock();
    calls = [];
  });

  it('fetches FR and EN with a generic UA, ≥ 1 s apart, and caches them', async () => {
    const fetcher = new MenuFetcher({ cacheDir, clock, fetchFn: server([ok, ok]) });
    const results = await fetcher.fetchMenus(['ozias-pizza']);
    expect(results.map((r) => r.status)).toEqual(['fetched', 'fetched']);
    expect(calls.map((c) => c.url)).toEqual([
      'https://order.restomenu.com/robots.txt',
      'https://order.restomenu.com/fr/ozias-pizza/menu',
      'https://order.restomenu.com/en/ozias-pizza/menu',
    ]);
    expect(new Set(calls.map((c) => c.ua))).toEqual(new Set([USER_AGENT]));
    expect(clock.sleeps).toEqual([1000, 1000]);
    expect(readFileSync(cacheFile(cacheDir, 'ozias-pizza', 'fr'), 'utf8')).toBe(MENU_HTML);
  });

  it('reads from the cache without any network on the second run', async () => {
    await new MenuFetcher({ cacheDir, clock, fetchFn: server([ok, ok]) }).fetchMenus([
      'ozias-pizza',
    ]);
    calls = [];
    const again = await new MenuFetcher({ cacheDir, clock, fetchFn: server([]) }).fetchMenus([
      'ozias-pizza',
    ]);
    expect(again.map((r) => r.status)).toEqual(['cached', 'cached']);
    expect(calls).toEqual([]);
  });

  it('retries 503 with backoff and honours Retry-After', async () => {
    const busy = () => new Response('', { status: 503, headers: { 'Retry-After': '10' } });
    const fetcher = new MenuFetcher({ cacheDir, clock, fetchFn: server([busy, busy, ok]) });
    expect((await fetcher.fetchPage('ozias-pizza', 'fr')).status).toBe('fetched');
    expect(clock.sleeps.filter((ms) => ms >= 2000)).toEqual([10_000, 10_000]);
  });

  it('gives up after the retry budget and does not retry a 404', async () => {
    const down = () => new Response('', { status: 502 });
    const failing = new MenuFetcher({
      cacheDir,
      clock,
      retries: 2,
      fetchFn: server([down, down, down]),
    });
    expect(await failing.fetchPage('ozias-pizza', 'fr')).toMatchObject({
      status: 'failed',
      reason: 'HTTP 502',
    });

    calls = [];
    const missing = new MenuFetcher({
      cacheDir,
      clock,
      fetchFn: server([() => new Response('', { status: 404 })]),
    });
    expect(await missing.fetchPage('gone', 'fr')).toMatchObject({
      status: 'failed',
      reason: 'HTTP 404',
    });
    expect(calls.filter((c) => c.url.includes('/gone/'))).toHaveLength(1);
  });

  it('respects robots.txt and refuses when robots.txt is unavailable', async () => {
    const blocked = new MenuFetcher({
      cacheDir,
      clock,
      fetchFn: server([], 'User-agent: *\nDisallow: /fr/\n'),
    });
    expect(await blocked.fetchPage('ozias-pizza', 'fr')).toMatchObject({ status: 'blocked' });

    const noRobots = new MenuFetcher({
      cacheDir,
      clock,
      retries: 0,
      fetchFn: () => Promise.resolve(new Response('', { status: 500 })),
    });
    await expect(noRobots.fetchPage('ozias-pizza', 'en')).rejects.toThrow(
      /robots\.txt unavailable/,
    );
  });

  it('treats a 4xx robots.txt as "no restrictions" (RFC 9309)', async () => {
    const fetchFn: FetchFn = (url) =>
      Promise.resolve(url.endsWith('/robots.txt') ? new Response('', { status: 403 }) : ok());
    const fetcher = new MenuFetcher({ cacheDir, clock, fetchFn });
    expect((await fetcher.fetchPage('ozias-pizza', 'fr')).status).toBe('fetched');
  });

  it("downloads an image asset once, checking that origin's robots.txt", async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    const fetchFn: FetchFn = (url, init) => {
      calls.push({ url, ua: init.headers['User-Agent'] });
      if (url.endsWith('/robots.txt')) return Promise.resolve(new Response('', { status: 404 }));
      return Promise.resolve(new Response(png, { headers: { 'Content-Type': 'image/png' } }));
    };
    const dest = join(cacheDir, 'assets', 'logo.png');
    const fetcher = new MenuFetcher({ cacheDir, clock, fetchFn });
    const src = 'https://cdn.example.com/web/img/place/1/logo.png';
    expect(await fetcher.fetchAsset(src, dest)).toMatchObject({
      status: 'fetched',
      contentType: 'image/png',
    });
    expect(new Uint8Array(readFileSync(dest))).toEqual(png);
    expect(calls.map((c) => c.url)).toEqual(['https://cdn.example.com/robots.txt', src]);
    expect(await fetcher.fetchAsset(src, dest)).toEqual({ status: 'cached', file: dest });
    expect(calls).toHaveLength(2);
  });

  it('refuses non-image responses and plain http assets', async () => {
    const fetcher = new MenuFetcher({
      cacheDir,
      clock,
      fetchFn: server([() => new Response('<html>')]),
    });
    const dest = join(cacheDir, 'x.png');
    expect(await fetcher.fetchAsset('https://order.restomenu.com/x.png', dest)).toMatchObject({
      status: 'failed',
    });
    expect(await fetcher.fetchAsset('http://order.restomenu.com/x.png', dest)).toMatchObject({
      status: 'failed',
    });
    expect(existsSync(dest)).toBe(false);
  });

  it('does not cache a page that is not a menu', async () => {
    const fetcher = new MenuFetcher({
      cacheDir,
      clock,
      fetchFn: server([() => new Response('<html>Login</html>')]),
    });
    expect(await fetcher.fetchPage('ozias-pizza', 'fr')).toMatchObject({ status: 'failed' });
    expect(existsSync(cacheFile(cacheDir, 'ozias-pizza', 'fr'))).toBe(false);
  });
});
