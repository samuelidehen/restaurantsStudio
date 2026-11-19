// Web-presence audit (T051, US-7 AC2): what the restaurant's current home page offers, read from
// its HTML. Pure functions; the network and Lighthouse live in site-audit.ts.
import type { SiteChecks } from '@rdsf/schema';
import { load } from 'cheerio';

/** Delivery and ordering platforms: a link there means ordering goes through a third party. */
const THIRD_PARTY = [
  'ubereats.com',
  'doordash.com',
  'skipthedishes.com',
  'restomenu.com',
  'grubhub.com',
  'chownow.com',
  'menufy.com',
  'foodbooking.com',
  'gloriafood.com',
  'order.online',
];
const ORDER_WORDS = /command|order|livraison|delivery|emporter|takeout|take-out|cueillette|pickup/i;
const SCHEMA_TYPES =
  /^(Restaurant|FoodEstablishment|LocalBusiness|FastFoodRestaurant|CafeOrCoffeeShop)$/;

const isThirdParty = (host: string) =>
  THIRD_PARTY.some((d) => host === d || host.endsWith(`.${d}`));

function hasRestaurantType(node: unknown): boolean {
  if (Array.isArray(node)) return node.some(hasRestaurantType);
  if (!node || typeof node !== 'object') return false;
  const o = node as Record<string, unknown>;
  const types = ([] as unknown[]).concat(o['@type'] ?? []);
  if (types.some((t) => typeof t === 'string' && SCHEMA_TYPES.test(t))) return true;
  return Object.values(o).some(hasRestaurantType);
}

/** Checks one home page. `url` is where the page was finally served from (after redirects). */
export function analyzeHtml(html: string, url: string): SiteChecks {
  const $ = load(html);
  const page = new URL(url);

  const french =
    /^fr/i.test($('html').attr('lang') ?? '') ||
    $('[hreflang^="fr"]').length > 0 ||
    $('a[href]')
      .toArray()
      .some((a) => {
        const text = $(a).text().trim();
        const href = $(a).attr('href') ?? '';
        return /^(fr|français|francais)$/i.test(text) || /\/fr(\/|$|\?)/.test(href);
      });

  let direct = false;
  let thirdParty = false;
  for (const a of $('a[href]').toArray()) {
    let target: URL;
    try {
      target = new URL($(a).attr('href') ?? '', page);
    } catch {
      continue;
    }
    if (!/^https?:$/.test(target.protocol)) continue;
    const label = `${$(a).text()} ${$(a).attr('aria-label') ?? ''}`;
    if (isThirdParty(target.hostname)) thirdParty = true;
    else if (target.hostname === page.hostname && ORDER_WORDS.test(`${label} ${target.pathname}`))
      direct = true;
  }

  const schema =
    $('script[type="application/ld+json"]')
      .toArray()
      .some((s) => {
        try {
          return hasRestaurantType(JSON.parse($(s).text()));
        } catch {
          return false;
        }
      }) ||
    $('[itemtype]')
      .toArray()
      .some((e) =>
        /schema\.org\/(Restaurant|FoodEstablishment|LocalBusiness)/.test(
          $(e).attr('itemtype') ?? '',
        ),
      );

  return {
    https: page.protocol === 'https:',
    french,
    ordering: direct ? 'direct' : thirdParty ? 'third-party' : 'none',
    schema,
    mobileViewport: /width\s*=\s*device-width/i.test(
      $('meta[name="viewport"]').attr('content') ?? '',
    ),
  };
}

/**
 * Domains the restaurant might own, from its name: "Ozias Pizza" → oziaspizza.com, ozias-pizza.com,
 * oziaspizza.ca, ozias-pizza.ca. Generic words ("restaurant", "inc") are dropped.
 */
export function candidateDomains(name: string): string[] {
  const words = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' et ')
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !['restaurant', 'resto', 'inc', 'ltee', 'le', 'la', 'les'].includes(w));
  if (!words.length) return [];
  const stems = [...new Set([words.join(''), words.join('-')])];
  return ['com', 'ca'].flatMap((tld) => stems.map((s) => `${s}.${tld}`));
}

/**
 * True when the page shows the restaurant's phone number, however it is written: with or without
 * area code or +1, and with spaces, dots, dashes or brackets.
 */
export function mentionsPhone(html: string, phone: string): boolean {
  const digits = phone.replace(/\D/g, '').slice(-10);
  if (digits.length < 10) return false;
  const sep = '[\\s.\\-\u00a0]*';
  const pattern = new RegExp(
    `(?<!\\d)(?:\\+?1${sep})?(?:\\(?${digits.slice(0, 3)}\\)?${sep})?${digits.slice(3, 6)}${sep}${digits.slice(6)}(?!\\d)`,
  );
  return pattern.test(load(html).text()) || pattern.test(html);
}
