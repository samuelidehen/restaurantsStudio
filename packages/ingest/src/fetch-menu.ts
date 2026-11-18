import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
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

type GetResult =
  | { ok: true; bytes: Uint8Array; contentType: string }
  | { ok: false; reason: string; status?: number };

export type AssetResult =
  | { status: 'cached'; file: string }
  | { status: 'fetched'; file: string; contentType: string }
  | { status: 'blocked' | 'failed'; reason: string };

const RETRYABLE = new Set([408, 425, 429, 500, 502, 503, 504]);

export class MenuFetcher {
  private readonly limiter: RateLimiter;
  private readonly fetchFn: FetchFn;
  private readonly clock: Clock;
  private readonly retries: number;
  private readonly robots = new Map<string, Promise<string>>();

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
  private async get(url: string, accept: string): Promise<GetResult> {
    let reason = '';
    let status: number | undefined;
    for (let attempt = 0; attempt <= this.retries; attempt++) {
      try {
        const res = await this.limiter.run(() =>
          this.fetchFn(url, { headers: { 'User-Agent': USER_AGENT, Accept: accept } }),
        );
        if (res.ok) {
          return {
            ok: true,
            bytes: new Uint8Array(await res.arrayBuffer()),
            contentType: res.headers.get('content-type') ?? '',
          };
        }
        status = res.status;
        reason = `HTTP ${String(res.status)}`;
        if (!RETRYABLE.has(res.status)) break;
        const retryAfter = Number(res.headers.get('retry-after'));
        await this.backoff(
          attempt,
          Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 0,
        );
      } catch (err) {
        status = undefined;
        reason = err instanceof Error ? err.message : String(err);
        await this.backoff(attempt, 0);
      }
    }
    return { ok: false, reason, ...(status === undefined ? {} : { status }) };
  }

  private async backoff(attempt: number, atLeastMs: number): Promise<void> {
    if (attempt >= this.retries) return;
    await this.clock.sleep(Math.max(atLeastMs, 2000 * 2 ** attempt));
  }

  /**
   * robots.txt, fetched once per origin per run. As in the robots.txt standard (RFC 9309), a 4xx
   * means no restrictions; a 5xx or network error means we fetch nothing from that origin.
   */
  private robotsTxt(origin: string): Promise<string> {
    let robots = this.robots.get(origin);
    if (!robots) {
      robots = this.get(`${origin}/robots.txt`, 'text/plain').then((r) => {
        if (r.ok) return new TextDecoder().decode(r.bytes);
        if (r.status !== undefined && r.status >= 400 && r.status < 500) return '';
        throw new Error(`${origin}/robots.txt unavailable (${r.reason}); refusing to fetch`);
      });
      this.robots.set(origin, robots);
    }
    return robots;
  }

  private async allowed(url: URL): Promise<boolean> {
    return robotsAllows(await this.robotsTxt(url.origin), url.pathname);
  }

  async fetchPage(slug: string, lang: Lang): Promise<PageResult> {
    const file = cacheFile(this.opts.cacheDir, slug, lang);
    if (!this.opts.force && existsSync(file)) return { slug, lang, status: 'cached', file };

    const url = new URL(`${ORIGIN}${menuPath(slug, lang)}`);
    if (!(await this.allowed(url))) {
      return { slug, lang, status: 'blocked', reason: `robots.txt disallows ${url.pathname}` };
    }
    const res = await this.get(url.href, 'text/html');
    if (!res.ok) return { slug, lang, status: 'failed', reason: res.reason };
    const body = new TextDecoder().decode(res.bytes);
    if (!body.includes('menu-item') && !body.includes('application/ld+json')) {
      return { slug, lang, status: 'failed', reason: 'response is not a menu page' };
    }
    mkdirSync(join(this.opts.cacheDir, 'html'), { recursive: true });
    writeFileSync(file, body);
    this.log(`fetched ${slug} ${lang}`);
    return { slug, lang, status: 'fetched', file };
  }

  /** Downloads an image once (never hot-linked, ADR-006). Skips the network if `dest` exists. */
  async fetchAsset(src: string, dest: string): Promise<AssetResult> {
    if (!this.opts.force && existsSync(dest)) return { status: 'cached', file: dest };
    const url = new URL(src);
    if (url.protocol !== 'https:')
      return { status: 'failed', reason: 'only https assets are fetched' };
    if (!(await this.allowed(url))) {
      return { status: 'blocked', reason: `robots.txt disallows ${url.pathname}` };
    }
    const res = await this.get(url.href, 'image/*');
    if (!res.ok) return { status: 'failed', reason: res.reason };
    if (!res.contentType.startsWith('image/')) {
      return { status: 'failed', reason: `not an image (${res.contentType || 'no content type'})` };
    }
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, res.bytes);
    this.log(`fetched ${url.href}`);
    return { status: 'fetched', file: dest, contentType: res.contentType };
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
