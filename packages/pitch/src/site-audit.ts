// The network half of the audit (T051): find the restaurant's site, read its home page politely
// (robots.txt, one request per second, generic user agent) and score it with Lighthouse (mobile).
import { RateLimiter, robotsAllows, USER_AGENT } from '@rdsf/ingest';
import type { LighthouseScores, SiteChecks } from '@rdsf/schema';
import { launch } from 'chrome-launcher';
import lighthouse from 'lighthouse';
import { lookup } from 'node:dns/promises';
import { analyzeHtml, candidateDomains, mentionsPhone } from './audit.ts';

const limiter = new RateLimiter(1000);

interface Page {
  html: string;
  url: string;
}

async function get(url: string): Promise<Response> {
  return limiter.run(() =>
    fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,*/*' },
      redirect: 'follow',
      signal: AbortSignal.timeout(15_000),
    }),
  );
}

/** The home page at `url`, after redirects; undefined when unreachable or not HTML. */
export async function fetchPage(url: string): Promise<Page | undefined> {
  try {
    const res = await get(url);
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('html')) return undefined;
    return { html: await res.text(), url: res.url || url };
  } catch {
    return undefined;
  }
}

/** robots.txt allows fetching the home page (a missing or unreadable file allows everything). */
export async function robotsAllowHome(url: string): Promise<boolean> {
  try {
    const res = await get(new URL('/robots.txt', url).href);
    return res.ok ? robotsAllows(await res.text(), '/') : true;
  } catch {
    return true;
  }
}

/**
 * The restaurant's own site: brand.json `currentSite` if set; otherwise the first domain guessed
 * from its name that resolves and shows its phone number (so a namesake elsewhere doesn't count).
 */
export async function findCurrentSite(
  restaurant: { name: string; phone: string },
  currentSite: string | undefined,
): Promise<{ url: string; source: 'brand.json' | 'guessed'; page?: Page } | undefined> {
  if (currentSite) return { url: currentSite, source: 'brand.json' };
  for (const domain of candidateDomains(restaurant.name)) {
    try {
      await lookup(domain);
    } catch {
      continue;
    }
    if (!(await robotsAllowHome(`https://${domain}/`))) continue;
    const page = (await fetchPage(`https://${domain}/`)) ?? (await fetchPage(`http://${domain}/`));
    if (page && mentionsPhone(page.html, restaurant.phone))
      return { url: page.url, source: 'guessed', page };
  }
  return undefined;
}

/** Checks a site's home page; an error message when it can't be read. */
export async function checkSite(
  url: string,
  page?: Page,
): Promise<{ checks: SiteChecks; url: string } | { error: string }> {
  if (!page && !(await robotsAllowHome(url)))
    return { error: 'robots.txt disallows the home page' };
  const home = page ?? (await fetchPage(url));
  if (!home) return { error: `unreachable: ${url}` };
  return { checks: analyzeHtml(home.html, home.url), url: home.url };
}

/**
 * Lighthouse mobile scores (its default emulation and throttling), in headless Chromium.
 * `skipAudits` drops audits that don't apply, e.g. `is-crawlable` for a demo that is noindexed on
 * purpose (ADR-028).
 */
export async function lighthouseScores(
  url: string,
  chromePath: string,
  skipAudits: string[] = [],
): Promise<LighthouseScores> {
  const chrome = await launch({ chromePath, chromeFlags: ['--headless=new'] });
  try {
    const result = await lighthouse(url, {
      port: chrome.port,
      logLevel: 'error',
      output: 'json',
      onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
      skipAudits,
    });
    if (!result) throw new Error(`Lighthouse returned nothing for ${url}`);
    const score = (id: string) => Math.round((result.lhr.categories[id]?.score ?? 0) * 100);
    return {
      performance: score('performance'),
      accessibility: score('accessibility'),
      bestPractices: score('best-practices'),
      seo: score('seo'),
    };
  } finally {
    chrome.kill();
  }
}
