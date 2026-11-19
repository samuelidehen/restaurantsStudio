// The last gate before dist/ leaves the machine (T061, constitution §2.1): every page noindexed,
// crawlers disallowed, no sitemap, and link previews pointing at the public demo host.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

/** Problems that must block a deploy; empty when dist/ is safe to publish. */
export function deployProblems(dist: string, origin: string): string[] {
  const problems: string[] = [];
  const read = (f: string) => readFileSync(join(dist, f), 'utf8');
  if (
    !existsSync(join(dist, '_headers')) ||
    !/^\/\*\s*\n\s+X-Robots-Tag: noindex/m.test(read('_headers'))
  )
    problems.push('_headers does not set X-Robots-Tag: noindex on /*');
  if (!existsSync(join(dist, 'robots.txt')) || !/^Disallow: \/\s*$/m.test(read('robots.txt')))
    problems.push('robots.txt does not disallow everything');
  const all = existsSync(dist) ? files(dist) : [];
  for (const f of all) {
    const rel = relative(dist, f);
    if (/sitemap[^/]*\.xml$/i.test(rel)) problems.push(`${rel}: sitemaps are not allowed on demos`);
    if (!rel.endsWith('.html')) continue;
    const html = readFileSync(f, 'utf8');
    if (!/<meta name="robots" content="noindex/.test(html))
      problems.push(`${rel}: no noindex meta`);
    const og = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1];
    if (og && !og.startsWith(`${origin}/`))
      problems.push(`${rel}: og:image ${og} is not on ${origin} (build with DEMO_ORIGIN)`);
  }
  if (!all.some((f) => relative(dist, f) === join('gallery', 'index.html')))
    problems.push('gallery/index.html is missing (pnpm demo:gallery)');
  return problems;
}
