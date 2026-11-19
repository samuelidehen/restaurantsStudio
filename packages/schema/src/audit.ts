import { z } from 'zod';
import { Slug } from './common.ts';

/** Lighthouse category scores, 0–100. */
export const LighthouseScores = z.strictObject({
  performance: z.number().int().min(0).max(100),
  accessibility: z.number().int().min(0).max(100),
  bestPractices: z.number().int().min(0).max(100),
  seo: z.number().int().min(0).max(100),
});

/** What a visitor and a search engine find on a site's home page (US-7 AC2). */
export const SiteChecks = z.strictObject({
  https: z.boolean(),
  french: z.boolean(),
  /** Ordering on the site itself, only through a third-party app, or not at all. */
  ordering: z.enum(['direct', 'third-party', 'none']),
  schema: z.boolean(),
  mobileViewport: z.boolean(),
});

/** `pitch-kit/<slug>/audit.json` (T051): the restaurant's current site next to the demo. */
export const Audit = z.strictObject({
  slug: Slug,
  auditedAt: z.iso.datetime(),
  current: z.strictObject({
    url: z.url().nullable(),
    /** brand.json `currentSite`, a domain guess confirmed by the phone number, or none found. */
    source: z.enum(['brand.json', 'guessed', 'none']),
    checks: SiteChecks.optional(),
    lighthouse: LighthouseScores.optional(),
    /** Why the site couldn't be checked (unreachable, robots.txt, Lighthouse failure). */
    error: z.string().optional(),
  }),
  demo: z.strictObject({
    url: z.string(),
    checks: SiteChecks,
    lighthouse: LighthouseScores.optional(),
  }),
});

export type LighthouseScores = z.infer<typeof LighthouseScores>;
export type SiteChecks = z.infer<typeof SiteChecks>;
export type Audit = z.infer<typeof Audit>;
