import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RateLimiter, systemClock, type Clock } from './rate-limit.ts';
import { robotsAllows } from './robots.ts';

export const ORIGIN = 'https://order.restomenu.com';
export const LANGS = ['fr', 'en'] as const;
export type Lang = (typeof LANGS)[number];

/** Generic, honest User-Agent (constitution §2.5). */
export const USER_AGENT = 'Mozilla/5.0 (compatible; MenuFetcher/0.1)';

export const menuPath = (slug: string, lang: Lang): string =>
  `/${lang}/${encodeURIComponent(slug)}/menu`;
export const cacheFile = (cacheDir: string, slug: string, lang: Lang): string =>
  join(cacheDir, 'html', `${slug}.${lang}.html`);

export type FetchFn = (url: string, init: { headers: Record<string, string> }) => Promise<Response>;

export interface FetcherOptions {
  cacheDir: string;
  force?: boolean;
  minIntervalMs?: number;
  retries?: number;
  fetchFn?: FetchFn;
  clock?: Clock;
  log?: (line: string) => void;
}

export type PageResult =
  | { slug: string; lang: Lang; status: 'cached' | 'fetched'; file: string }
  | { slug: string; lang: Lang; status: 'blocked' | 'failed'; reason: string };

const RETRYABLE = new Set([408, 425, 429, 500, 502, 503, 504]);

export class MenuFetcher {
  private readonly limiter: RateLimiter;
  private readonly fetchFn: FetchFn;
  private readonly clock: Clock;
  private readonly retries: number;
  private robots: Promise<string> | undefined;

  constructor(private readonly opts: FetcherOptions) {
    this.clock = opts.clock ?? systemClock;
    this.limiter = new RateLimiter(opts.minIntervalMs ?? 1000, this.clock);
    this.fetchFn = opts.fetchFn ?? ((url, init) => fetch(url, init));
    this.retries = opts.retries ?? 3;
  }

  private log(line: string): void {
    this.opts.log?.(line);
  }

  /** One rate-limited GET with retries and exponential backoff; honours `Retry-After`. */
  private async get(
    url: string,
  ): Promise<{ ok: true; body: string } | { ok: false; reason: string }> {
    let reason = '';
    for (let attempt = 0; attempt <= this.retries; attempt++) {
      try {
        const res = await this.limiter.run(() =>
          this.fetchFn(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' } }),
        );
        if (res.ok) return { ok: true, body: await res.text() };
        reason = `HTTP ${String(res.status)}`;
        if (!RETRYABLE.has(res.status)) break;
        const retryAfter = Number(res.headers.get('retry-after'));
        await this.backoff(
          attempt,
          Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 0,
        );
      } catch (err) {
        reason = err instanceof Error ? err.message : String(err);
        await this.backoff(attempt, 0);
      }
    }
    return { ok: false, reason };
  }

  private async backoff(attempt: number, atLeastMs: number): Promise<void> {
    if (attempt >= this.retries) return;
    await this.clock.sleep(Math.max(atLeastMs, 2000 * 2 ** attempt));
  }

  /** robots.txt is fetched once per run; if it can't be read we fetch nothing. */
  private robotsTxt(): Promise<string> {
    this.robots ??= this.get(`${ORIGIN}/robots.txt`).then((r) => {
      if (!r.ok) throw new Error(`robots.txt unavailable (${r.reason}); refusing to fetch`);
      return r.body;
    });
    return this.robots;
  }

  async fetchPage(slug: string, lang: Lang): Promise<PageResult> {
    const file = cacheFile(this.opts.cacheDir, slug, lang);
    if (!this.opts.force && existsSync(file)) return { slug, lang, status: 'cached', file };

    const path = menuPath(slug, lang);
    if (!robotsAllows(await this.robotsTxt(), path)) {
      return { slug, lang, status: 'blocked', reason: `robots.txt disallows ${path}` };
    }
    const res = await this.get(`${ORIGIN}${path}`);
    if (!res.ok) return { slug, lang, status: 'failed', reason: res.reason };
    if (!res.body.includes('menu-item') && !res.body.includes('application/ld+json')) {
      return { slug, lang, status: 'failed', reason: 'response is not a menu page' };
    }
    mkdirSync(join(this.opts.cacheDir, 'html'), { recursive: true });
    writeFileSync(file, res.body);
    this.log(`fetched ${slug} ${lang}`);
    return { slug, lang, status: 'fetched', file };
  }

  async fetchMenus(slugs: string[]): Promise<PageResult[]> {
    const results: PageResult[] = [];
    for (const slug of slugs) {
      for (const lang of LANGS) results.push(await this.fetchPage(slug, lang));
    }
    return results;
  }
}

export const readCached = (cacheDir: string, slug: string, lang: Lang): string | undefined => {
  const file = cacheFile(cacheDir, slug, lang);
  return existsSync(file) ? readFileSync(file, 'utf8') : undefined;
};
