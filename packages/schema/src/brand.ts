import { z } from 'zod';
import { AssetPath, Cents, HexColor, Localized } from './common.ts';

/** Delivery defaults (ADR-010). The fee drops to 0 when the restaurant advertises free delivery. */
export const DELIVERY_DEFAULTS = {
  deliveryFeeCents: 399,
  freeDeliveryOverCents: 3500,
  deliveryRadiusKm: 10,
} as const;

/**
 * `brand.json`: written by hand and never by tooling. Every field is optional so an empty `{}` is
 * valid; strict so a typo fails the build instead of being silently ignored.
 */
export const Brand = z.strictObject({
  // Unset: chosen from the cuisine (site/src/lib/template.ts, ADR-027).
  template: z.enum(['classic', 'modern', 'fresh']).optional(),
  colors: z
    .strictObject({ primary: HexColor, accent: HexColor, bg: HexColor, text: HexColor })
    .partial()
    .optional(),
  fonts: z.strictObject({ heading: z.string().min(1), body: z.string().min(1) }).optional(),
  logo: AssetPath.optional(),
  // A library hero (`hero-3`, content/photos/, ADR-029) instead of the one picked from the slug.
  hero: AssetPath.optional(),
  // false: no library food photos on this site (e.g. once the restaurant sends its own).
  photos: z.boolean().default(true),
  tagline: Localized.optional(),
  deliveryFeeCents: Cents.optional(),
  freeDeliveryOverCents: Cents.optional(),
  deliveryRadiusKm: z.number().positive().max(50).optional(),
  bestSellers: z.array(z.string().min(1)).optional(),
  upsellSections: z.array(z.string().min(1)).optional(),
  showAppComparison: z.boolean().default(true),
  // The restaurant's own website, for the pitch-kit audit (T051).
  currentSite: z.url({ protocol: /^https?$/ }).optional(),
});

export type Brand = z.infer<typeof Brand>;
export type BrandInput = z.input<typeof Brand>;
