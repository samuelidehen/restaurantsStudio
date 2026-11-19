// One Astro build per restaurant (plan §8), shared by demo:build and demo:batch.
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ensureDeployToken } from './deploy-token.ts';

export const CONTENT = resolve('content/restaurants');
export const DIST = resolve('dist');

export type SiteMode = 'demo' | 'production';
export const siteMode = (): SiteMode =>
  process.env['SITE_MODE'] === 'production' ? 'production' : 'demo';

export interface BuildResult {
  slug: string;
  ok: boolean;
  dir?: string;
  ms: number;
  /** Build output, kept for failures. */
  log: string;
}

const SITE = resolve('site');

/**
 * A private copy of the site for one parallel build slot: Astro builds that share a project
 * directory delete each other's emitted images. Sources are copied, node_modules is linked, and
 * `content` sits at the same relative place so the site's logo glob still resolves.
 */
export function prepareWorker(n: number): string {
  const base = resolve('.cache/build-workers', String(n));
  rmSync(base, { recursive: true, force: true });
  const site = join(base, 'site');
  mkdirSync(site, { recursive: true });
  for (const f of ['src', 'public', 'astro.config.mjs', 'package.json', 'tsconfig.json'])
    if (existsSync(join(SITE, f))) cpSync(join(SITE, f), join(site, f), { recursive: true });
  symlinkSync(join(SITE, 'node_modules'), join(site, 'node_modules'));
  symlinkSync(resolve('content'), join(base, 'content'));
  return site;
}

/**
 * Builds one demo into dist/<slug>-<token>/, from `site/` or from a worker copy (`root`).
 */
export function buildDemo(
  slug: string,
  {
    mode = siteMode(),
    echo = false,
    root = SITE,
  }: { mode?: SiteMode; echo?: boolean; root?: string } = {},
): Promise<BuildResult> {
  const start = Date.now();
  if (!existsSync(join(CONTENT, slug, 'menu.json')))
    return Promise.resolve({
      slug,
      ok: false,
      ms: 0,
      log: `no menu.json. Run pnpm data:fetch ${slug} && pnpm data:parse ${slug}`,
    });
  const dir = `${slug}-${ensureDeployToken(CONTENT, slug)}`;
  mkdirSync(DIST, { recursive: true });
  return new Promise((done) => {
    const child = spawn(join(SITE, 'node_modules', '.bin', 'astro'), ['build'], {
      cwd: root,
      stdio: echo ? 'inherit' : 'pipe',
      env: {
        ...process.env,
        SLUG: slug,
        SITE_MODE: mode,
        CONTENT_DIR: CONTENT,
        DEMO_BASE: `/${dir}/`,
        DEMO_OUT: join(DIST, dir),
        ...(root !== SITE && { DEMO_CACHE: join(root, '..', 'cache') }),
      },
    });
    let log = '';
    child.stdout?.on('data', (d: Buffer) => (log += d.toString()));
    child.stderr?.on('data', (d: Buffer) => (log += d.toString()));
    child.on('close', (code) => {
      done({ slug, ok: code === 0, dir, ms: Date.now() - start, log });
    });
  });
}

/** Demo safety (constitution §2.1): noindex header on every path, crawlers disallowed, no sitemap. */
export function writeDemoGuards(): void {
  mkdirSync(DIST, { recursive: true });
  writeFileSync(join(DIST, '_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n');
  writeFileSync(join(DIST, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
}

/**
 * Runs `task` over `items` with at most `jobs` at a time, keeping the input order in the results.
 * Each task gets its worker number (0…jobs-1), so a worker can own a resource.
 */
export async function pool<T, R>(
  items: T[],
  jobs: number,
  task: (item: T, worker: number) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array<R>(items.length);
  let next = 0;
  const worker = async (w: number) => {
    while (next < items.length) {
      const i = next++;
      results[i] = await task(items[i] as T, w);
    }
  };
  await Promise.all(Array.from({ length: Math.min(jobs, items.length) }, (_, w) => worker(w)));
  return results;
}
