import { z } from 'zod';
import { IsoDateTime, Localized, Slug, Time, Weekday } from './common.ts';

/** One opening interval. `closes` earlier than `opens` means it closes after midnight. */
export const HoursInterval = z.strictObject({ day: Weekday, opens: Time, closes: Time });

/** A public deal from the source JSON-LD `makesOffer`, e.g. "10% off online orders". */
export const Offer = z.strictObject({
  id: z.string().min(1),
  title: Localized,
  description: Localized.optional(),
  percentOff: z.number().gt(0).lte(100).optional(),
  validThrough: IsoDateTime.optional(),
});

const LatLng = z.strictObject({
  lat: z.number().gte(-90).lte(90),
  lng: z.number().gte(-180).lte(180),
});

/** The restaurant's published delivery zone, from JSON-LD `serviceArea` (ADR-021). */
export const DeliveryArea = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('circle'), radiusKm: z.number().positive().max(100) }),
  z.strictObject({ kind: z.literal('polygon'), points: z.array(LatLng).min(3) }),
]);

export const Address = z.strictObject({
  street: z.string().min(1),
  city: z.string().min(1),
  province: z.string().min(2),
  postal: z.string().min(1),
  country: z.string().min(1),
});

export const Restaurant = z.strictObject({
  slug: Slug,
  name: z.string().trim().min(1),
  phone: z.string().regex(/\d{3}\D*\d{4}$/, 'must be a phone number'),
  address: Address,
  geo: LatLng,
  // Days with no interval are closed; a day may appear twice for split shifts.
  hours: z.array(HoursInterval),
  payment: z.array(z.string().min(1)),
  offers: z.array(Offer),
  cuisine: z.array(z.string().min(1)),
  // Parsed from the CSV's "✓ …" flags (ADR-010).
  features: z.strictObject({ freeDelivery: z.boolean(), cash: z.boolean(), paypal: z.boolean() }),
  sourceUrl: z.url({ protocol: /^https$/ }),
  type: z.enum(['standalone', 'multi-location']),
  importedAt: IsoDateTime,
  // Set by JSON-LD enrichment (T015); the import then keeps enrichment-owned fields (ADR-019).
  enrichedAt: IsoDateTime.optional(),
  deliveryArea: DeliveryArea.optional(),
});

export type HoursInterval = z.infer<typeof HoursInterval>;
export type Offer = z.infer<typeof Offer>;
export type DeliveryArea = z.infer<typeof DeliveryArea>;
export type Address = z.infer<typeof Address>;
export type Restaurant = z.infer<typeof Restaurant>;
