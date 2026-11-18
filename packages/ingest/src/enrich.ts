import { load } from 'cheerio';
import {
  Restaurant,
  parseOrThrow,
  type DeliveryArea,
  type HoursInterval,
  type Menu,
  type Offer,
  type Restaurant as RestaurantT,
} from '@rdsf/schema';
import { mergeMidnightContinuations } from './hours-text.ts';
import { canonicalJson } from './json.ts';

type Json = Record<string, unknown>;

const DAYS: Record<string, HoursInterval['day']> = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
};

const isObject = (v: unknown): v is Json =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : v === undefined ? [] : [v]);

/** The page's schema.org `Restaurant` JSON-LD block, if any. */
export function readJsonLd(html: string): Json | undefined {
  const $ = load(html);
  for (const el of $('script[type="application/ld+json"]').toArray()) {
    try {
      const data: unknown = JSON.parse($(el).text());
      const found = list(data).find((d) => isObject(d) && list(d['@type']).includes('Restaurant'));
      if (isObject(found)) return found;
    } catch {
      // A broken block is skipped; the CSV values stay in place.
    }
  }
  return undefined;
}

/** `openingHoursSpecification` → intervals, with the same midnight merge as the CSV import. */
export function hoursFromJsonLd(ld: Json): HoursInterval[] {
  const out: HoursInterval[] = [];
  for (const spec of list(ld['openingHoursSpecification']).filter(isObject)) {
    const opens = str(spec['opens']).slice(0, 5);
    const closes = str(spec['closes']).slice(0, 5);
    for (const d of list(spec['dayOfWeek'])) {
      const day = DAYS[str(d).replace('http://schema.org/', '').replace('https://schema.org/', '')];
      if (day && /^\d{2}:\d{2}$/.test(opens) && /^\d{2}:\d{2}$/.test(closes))
        out.push({ day, opens, closes });
    }
  }
  return mergeMidnightContinuations(out);
}

/** `makesOffer` in FR and EN → offers. The percentage only exists in the text ("10% OFF…"). */
export function offersFromJsonLd(fr: Json, en: Json | undefined): Offer[] {
  const frOffers = list(fr['makesOffer']).filter(isObject);
  const enOffers = list(en?.['makesOffer']).filter(isObject);
  return frOffers.flatMap((f, i) => {
    const e = enOffers[i];
    const title = { fr: str(f['name']), en: str(e?.['name']) || str(f['name']) };
    if (!title.fr) return [];
    const desc = {
      fr: str(f['description']),
      en: str(e?.['description']) || str(f['description']),
    };
    const pct = /(\d{1,2}(?:[.,]\d+)?)\s*%/.exec(`${title.fr} ${title.en}`)?.[1];
    const validThrough = str(f['validThrough']);
    return [
      {
        id: `offer-${String(i + 1)}`,
        title,
        ...(desc.fr ? { description: desc } : {}),
        ...(pct ? { percentOff: Number(pct.replace(',', '.')) } : {}),
        ...(validThrough ? { validThrough } : {}),
      },
    ];
  });
}

/** `serviceArea` → circle (`"10 km"`, `"3 km km"`) or polygon (a JSON string of lat/lng points). */
export function deliveryAreaFromJsonLd(ld: Json): DeliveryArea | undefined {
  const area = ld['serviceArea'];
  if (!isObject(area)) return undefined;
  const km = /(\d+(?:[.,]\d+)?)\s*km/i.exec(str(area['circle']))?.[1];
  if (km) return { kind: 'circle', radiusKm: Number(km.replace(',', '.')) };
  try {
    const raw: unknown =
      typeof area['polygon'] === 'string' ? JSON.parse(area['polygon']) : area['polygon'];
    const points = list(raw)
      .filter(isObject)
      .map((p) => ({ lat: Number(p['lat']), lng: Number(p['lng']) }))
      .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
    return points.length >= 3 ? { kind: 'polygon', points } : undefined;
  } catch {
    return undefined;
  }
}

const CUISINES: [string, RegExp][] = [
  ['pizza', /pizz/i],
  ['sushi', /sushi|maki|nigiri|sashimi|temaki/i],
  ['indian', /biryani|tandoor|naan|masala|curry|korma|vindaloo|thali|pakora|samosa/i],
  ['greek', /souvlaki|gyro|pita|tzatziki|grec|greek|moussaka/i],
  ['lebanese', /shawarma|chawarma|falafel|toum|libanais|lebanese/i],
  ['chinese', /chinois|chinese|general tao|chow mein|egg roll|wonton|dim sum/i],
  ['thai', /thaï|thai|pad thai|tom yum/i],
  ['vietnamese', /pho|phở|banh mi|vermicelle|vietnam/i],
  ['burgers', /burger/i],
  ['subs', /\bsubs?\b|sous-marin/i],
  ['poutine', /poutine/i],
  ['pasta', /pâtes|pasta|spaghetti|lasagn/i],
  ['wings', /\bwings?\b|ailes/i],
];

/** Cuisine tags from section names, strongest first (`servesCuisine` is always "mixed"). */
export function cuisineFromMenu(menu: Menu): string[] {
  const score = new Map<string, number>();
  for (const s of menu.sections) {
    for (const [tag, re] of CUISINES) {
      // A matching section name counts as 5 items.
      const hits =
        (re.test(`${s.name.fr} ${s.name.en}`) ? 5 : 0) +
        s.items.filter((i) => re.test(`${i.name.fr} ${i.name.en}`)).length;
      if (hits) score.set(tag, (score.get(tag) ?? 0) + hits);
    }
  }
  return [...score.entries()]
    .filter(([, n]) => n >= 3)
    .sort((a, b) => b[1] - a[1])
    .map(([tag]) => tag);
}

export interface EnrichInput {
  restaurant: RestaurantT;
  frHtml: string;
  enHtml: string;
  menu: Menu;
  now: string;
}

/** Fills the enrichment-owned fields of `restaurant.json` (ADR-019) from the pages' JSON-LD and the menu. */
export function enrichRestaurant({
  restaurant,
  frHtml,
  enHtml,
  menu,
  now,
}: EnrichInput): RestaurantT {
  const fr = readJsonLd(frHtml);
  const en = readJsonLd(enHtml);
  const hours = fr ? hoursFromJsonLd(fr) : [];
  const deliveryArea = fr ? deliveryAreaFromJsonLd(fr) : undefined;
  const next: Partial<RestaurantT> = {
    ...restaurant,
    offers: fr ? offersFromJsonLd(fr, en) : [],
    cuisine: cuisineFromMenu(menu),
    hours: hours.length ? hours : restaurant.hours,
    deliveryArea,
  };
  if (!deliveryArea) delete next.deliveryArea;
  // Unchanged content keeps the old enrichedAt, so re-runs don't touch the file (ADR-019).
  const same =
    canonicalJson({ ...next, enrichedAt: '' }) === canonicalJson({ ...restaurant, enrichedAt: '' });
  return parseOrThrow(Restaurant, same ? restaurant : { ...next, enrichedAt: now }, {
    slug: restaurant.slug,
    file: 'restaurant.json',
  });
}
