import {
  Restaurant,
  validate,
  type FieldIssue,
  type Restaurant as RestaurantT,
} from '@rdsf/schema';
import { parseHoursText } from './hours-text.ts';

export interface RowResult {
  slug: string;
  restaurant?: RestaurantT;
  issues: FieldIssue[];
  warnings: string[];
}

/** The "✓ …" flags glued to the front of `menu_categories`, e.g. `✓ Free Delivery ✓ CashPizza, …`. */
export function parseFeatureFlags(menuCategories: string): RestaurantT['features'] {
  const head = menuCategories.slice(0, 60);
  return {
    freeDelivery: /✓\s*Free Delivery/.test(head),
    cash: /✓\s*Cash/.test(head),
    paypal: /✓\s*Paypal/.test(head),
  };
}

/** `1819-825-0-825` → `(819) 825-0825`. Anything that isn't a 10-digit NANP number is left as is. */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const ten = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  if (ten.length !== 10) return raw.trim();
  return `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}`;
}

const num = (v: string): number => (v.trim() === '' ? Number.NaN : Number(v));

export function rowToRestaurant(row: Record<string, string>, importedAt: string): RowResult {
  const slug = row['slug'] ?? '';
  const { hours, warnings } = parseHoursText(row['hours'] ?? '');
  const candidate = {
    slug,
    name: (row['name'] ?? '').trim(),
    phone: normalizePhone(row['phone'] ?? ''),
    address: {
      street: (row['street'] ?? '').trim(),
      city: (row['city'] ?? '').trim(),
      province: (row['province'] ?? '').trim(),
      postal: (row['postal'] ?? '').trim(),
      country: (row['country'] ?? '').trim(),
    },
    geo: { lat: num(row['lat'] ?? ''), lng: num(row['lng'] ?? '') },
    hours,
    payment: (row['payment'] ?? '')
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean),
    offers: [],
    cuisine: [],
    features: parseFeatureFlags(row['menu_categories'] ?? ''),
    sourceUrl: (row['order_url'] ?? '').trim(),
    type: row['type'],
    importedAt,
  };
  const result = validate(Restaurant, candidate, {
    slug: slug || '(no slug)',
    file: 'restaurant.json',
  });
  return result.ok
    ? { slug, restaurant: result.data, issues: [], warnings }
    : { slug, issues: result.error.issues, warnings };
}
