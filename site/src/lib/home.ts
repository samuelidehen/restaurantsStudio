import type { Brand, Item, Menu, Restaurant } from '@rdsf/schema';
import { DELIVERY_DEFAULTS } from '@rdsf/schema';

export interface Featured {
  item: Item;
  sectionId: string;
}

const priced = (i: Item): boolean => i.priceCents !== null && !i.flags.includes('missing-price');

/**
 * Best-sellers for the home carousel: the ids in `brand.json` when set (unknown ids are skipped),
 * otherwise the first priced, not-yet-picked item of each section, which is how these menus are ordered.
 */
export function bestSellers(menu: Menu, brand: Pick<Brand, 'bestSellers'>, limit = 6): Featured[] {
  const all = menu.sections.flatMap((s) => s.items.map((item) => ({ item, sectionId: s.id })));
  if (brand.bestSellers?.length) {
    return brand.bestSellers
      .map((id) => all.find((f) => f.item.id === id))
      .filter((f): f is Featured => f !== undefined)
      .slice(0, limit);
  }
  const picks: Featured[] = [];
  const names = new Set<string>();
  for (const section of menu.sections) {
    // Deal sections often repeat the first pizza ("2 for 1"), so skip names already picked.
    const item = section.items.find((i) => priced(i) && !names.has(i.name.fr.toLowerCase()));
    if (item) names.add(item.name.fr.toLowerCase());
    if (item) picks.push({ item, sectionId: section.id });
    if (picks.length === limit) break;
  }
  return picks;
}

/** Menu teaser: the sections with at least one priced item, in menu order. */
export const teaserSections = (menu: Menu, limit = 8): Menu['sections'] =>
  menu.sections.filter((s) => s.items.some(priced)).slice(0, limit);

/** Delivery terms after brand.json overrides (ADR-010; the "Free Delivery" flag is ignored, ADR-020). */
export function deliveryTerms(brand: Pick<Brand, 'deliveryFeeCents' | 'freeDeliveryOverCents'>): {
  feeCents: number;
  freeOverCents: number;
} {
  return {
    feeCents: brand.deliveryFeeCents ?? DELIVERY_DEFAULTS.deliveryFeeCents,
    freeOverCents: brand.freeDeliveryOverCents ?? DELIVERY_DEFAULTS.freeDeliveryOverCents,
  };
}

/** Offers still valid at build time. */
export const activeOffers = (restaurant: Restaurant, now: Date): Restaurant['offers'] =>
  restaurant.offers.filter((o) => !o.validThrough || new Date(o.validThrough) > now);

/** A directions link that opens the phone's maps app or the browser. */
export const directionsHref = (r: Restaurant): string =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${r.name}, ${r.address.street}, ${r.address.city}, ${r.address.province} ${r.address.postal}`,
  )}`;

/** A reviews search for the restaurant (no affiliation implied; it's a public search link). */
export const reviewsHref = (r: Restaurant): string =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.name} ${r.address.street} ${r.address.city}`)}`;

/** The online discount applied at checkout (US-5 AC2): the best active percentage offer, if any. */
export function checkoutOffer(
  restaurant: Restaurant,
  now: Date,
): { id: string; percentOff: number } | undefined {
  let best: { id: string; percentOff: number } | undefined;
  for (const o of activeOffers(restaurant, now)) {
    if (o.percentOff !== undefined && o.percentOff > (best?.percentOff ?? 0))
      best = { id: o.id, percentOff: o.percentOff };
  }
  return best;
}
