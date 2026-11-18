import { z } from 'zod';

/**
 * Restaurant slug exactly as in the source URL, e.g. `ozias-pizza`. A few real slugs use capitals
 * or underscores (`Pizza-St-Michel`, `baran_pizza`), so those are allowed; separators can't repeat.
 */
export const Slug = z.string().regex(/^[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)*$/, 'must be a URL slug');

/** Non-negative money amount in integer cents (constitution §4.3). */
export const Cents = z.number().int().nonnegative();

/** Signed integer cents, for option price deltas. */
export const DeltaCents = z.number().int();

/** 24-hour wall-clock time, `HH:MM`. `24:00` is allowed as a closing time. */
export const Time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/, 'must be HH:MM');

export const Weekday = z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);

const nonEmpty = z.string().trim().min(1);

/** Text in both locales. French is the default (constitution §4.1); English is an equal translation. */
export const Localized = z.strictObject({ fr: nonEmpty, en: nonEmpty });

export const IsoDateTime = z.iso.datetime({ offset: true });
export const IsoDate = z.iso.date();

/** Repo-relative asset path; remote URLs are rejected so assets are never hot-linked (ADR-006). */
export const AssetPath = z
  .string()
  .min(1)
  .refine(
    (p) => !/^[a-z]+:\/\//i.test(p) && !p.startsWith('//'),
    'must be a local asset path, not a URL',
  );

export const HexColor = z.string().regex(/^#[0-9a-f]{6}$/i, 'must be a #rrggbb colour');

export type Localized = z.infer<typeof Localized>;
