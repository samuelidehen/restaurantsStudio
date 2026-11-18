import type { Menu, Restaurant } from '@rdsf/schema';
import type { Lang } from '../i18n/i18n.ts';

const DAY: Record<string, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};

const price = (cents: number): string => (cents / 100).toFixed(2);

export interface JsonLdOptions {
  lang: Lang;
  /** Absolute page URLs exist only in production (a real domain); demos omit them. */
  homeUrl?: string | undefined;
  menuUrl?: string | undefined;
  logoUrl?: string | undefined;
  cuisines: string[];
  now: Date;
}

/**
 * schema.org `Restaurant` with opening hours, offers and (optionally) the full `Menu` (US-6 AC1).
 * Items without a price are listed without an `offers` price.
 */
export function restaurantJsonLd(
  restaurant: Restaurant,
  menu: Menu | undefined,
  opts: JsonLdOptions,
): Record<string, unknown> {
  const { address, geo } = restaurant;
  const offers = restaurant.offers.filter(
    (o) => !o.validThrough || new Date(o.validThrough) > opts.now,
  );
  return {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: restaurant.name,
    ...(opts.homeUrl ? { '@id': `${opts.homeUrl}#restaurant`, url: opts.homeUrl } : {}),
    ...(opts.logoUrl ? { logo: opts.logoUrl, image: opts.logoUrl } : {}),
    telephone: `+1${restaurant.phone.replace(/\D/g, '').slice(-10)}`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: address.street,
      addressLocality: address.city,
      addressRegion: address.province,
      postalCode: address.postal,
      addressCountry: address.country === 'United States' ? 'US' : 'CA',
    },
    geo: { '@type': 'GeoCoordinates', latitude: geo.lat, longitude: geo.lng },
    ...(opts.cuisines.length ? { servesCuisine: opts.cuisines } : {}),
    ...(restaurant.payment.length ? { paymentAccepted: restaurant.payment.join(', ') } : {}),
    currenciesAccepted: menu?.currency ?? 'CAD',
    inLanguage: opts.lang === 'fr' ? 'fr-CA' : 'en-CA',
    openingHoursSpecification: restaurant.hours.map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: `https://schema.org/${DAY[h.day] ?? h.day}`,
      opens: h.opens,
      closes: h.closes === '24:00' ? '23:59' : h.closes,
    })),
    ...(offers.length
      ? {
          makesOffer: offers.map((o) => ({
            '@type': 'Offer',
            name: o.title[opts.lang],
            ...(o.description ? { description: o.description[opts.lang] } : {}),
            ...(o.validThrough ? { validThrough: o.validThrough } : {}),
          })),
        }
      : {}),
    ...(menu
      ? {
          hasMenu: {
            '@type': 'Menu',
            name: `Menu ${restaurant.name}`,
            ...(opts.menuUrl ? { url: opts.menuUrl } : {}),
            inLanguage: opts.lang === 'fr' ? 'fr-CA' : 'en-CA',
            hasMenuSection: menu.sections.map((s) => ({
              '@type': 'MenuSection',
              name: s.name[opts.lang],
              hasMenuItem: s.items.map((i) => ({
                '@type': 'MenuItem',
                name: i.name[opts.lang],
                ...(i.description ? { description: i.description[opts.lang] } : {}),
                ...(i.priceCents === null
                  ? {}
                  : {
                      offers: {
                        '@type': 'Offer',
                        price: price(i.priceCents),
                        priceCurrency: menu.currency,
                      },
                    }),
              })),
            })),
          },
        }
      : {}),
  };
}

/** Safe to inline in `<script type="application/ld+json">`. */
export const serializeJsonLd = (data: unknown): string =>
  JSON.stringify(data).replace(/</g, '\\u003c');
