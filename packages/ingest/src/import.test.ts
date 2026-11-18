import { mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Restaurant } from '@rdsf/schema';
import { normalizePhone, parseFeatureFlags, rowToRestaurant } from './csv-row.ts';
import { formatReport, runImport, type ImportOptions } from './import.ts';

const HEADER =
  'type,name,phone,street,city,province,postal,country,lat,lng,hours,payment,menu_categories,order_url,locations_on_platform,brand_key,slug';

const record = (o: Partial<Record<string, string>> = {}): Record<string, string> => ({
  type: 'standalone',
  name: 'Ozias Pizza',
  phone: '(450) 446-0909',
  street: '315 Chemin Ozias-Leduc',
  city: 'Otterburn Park',
  province: 'QC',
  postal: 'J3H 4A7',
  country: 'Canada',
  lat: '45.5450824',
  lng: '-73.1861994',
  hours: 'Mon 11:00-22:00; Fri 11:00-23:00',
  payment: 'Credit, Cash',
  menu_categories: '✓ Free Delivery ✓ CashPizza, Poutines',
  order_url: 'https://order.restomenu.com/en/ozias-pizza/menu',
  locations_on_platform: '1',
  brand_key: 'ozias pizza',
  slug: 'ozias-pizza',
  ...o,
});

const row = (o: Partial<Record<string, string>> = {}): string => {
  const r = record(o);
  return HEADER.split(',')
    .map((k) => `"${(r[k] ?? '').replaceAll('"', '""')}"`)
    .join(',');
};

describe('parseFeatureFlags', () => {
  it('reads the flags glued to the category list', () => {
    expect(parseFeatureFlags('✓ Free Delivery ✓ CashPizza, Subs')).toEqual({
      freeDelivery: true,
      cash: true,
      paypal: false,
    });
    expect(parseFeatureFlags('✓ Free Delivery ✓ Cash ✓ PaypalNew! Rice Bowls').paypal).toBe(true);
    expect(parseFeatureFlags('Pizza, Paypal specials')).toEqual({
      freeDelivery: false,
      cash: false,
      paypal: false,
    });
  });
});

describe('normalizePhone', () => {
  it('formats 10- and 11-digit numbers and leaves others alone', () => {
    expect(normalizePhone('1819-825-0-825')).toBe('(819) 825-0825');
    expect(normalizePhone('(450) 446-0909')).toBe('(450) 446-0909');
    expect(normalizePhone('514.555.1234')).toBe('(514) 555-1234');
    expect(normalizePhone('n/a')).toBe('n/a');
  });
});

describe('rowToRestaurant', () => {
  const parse = (o: Partial<Record<string, string>>) =>
    rowToRestaurant(record(o), '2026-11-18T12:00:00Z');

  it('builds a valid restaurant', () => {
    const r = parse({}).restaurant;
    expect(r?.address.city).toBe('Otterburn Park');
    expect(r?.payment).toEqual(['Credit', 'Cash']);
    expect(r?.geo).toEqual({ lat: 45.5450824, lng: -73.1861994 });
  });

  it('reports invalid rows by slug and field', () => {
    const result = parse({ phone: 'n/a', lat: '' });
    expect(result.restaurant).toBeUndefined();
    expect(result.issues.map((i) => i.field)).toEqual(['phone', 'geo.lat']);
  });
});

describe('runImport', () => {
  let dir: string;
  let opts: ImportOptions;

  const write = (rows: string[]) => {
    writeFileSync(opts.csvPath, `\uFEFF${HEADER}\n${rows.join('\n')}\n`);
  };
  const restaurantFile = (slug: string) => join(opts.contentDir, slug, 'restaurant.json');
  const readRestaurant = (slug: string) =>
    JSON.parse(readFileSync(restaurantFile(slug), 'utf8')) as Restaurant;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'rdsf-import-'));
    opts = {
      csvPath: join(dir, 'r.csv'),
      contentDir: join(dir, 'content'),
      provinces: ['QC'],
      includeChains: false,
      now: '2026-11-18T12:00:00Z',
    };
  });

  it('imports only Québec standalone rows by default (ADR-011)', () => {
    write([
      row(),
      row({ slug: 'boston-pizza-ma', province: 'MA' }),
      row({ slug: 'chain-pizza', type: 'multi-location' }),
    ]);
    const report = runImport(opts);
    expect(report.created).toEqual(['ozias-pizza']);
    expect(report.filteredOut).toBe(2);
    expect(runImport({ ...opts, provinces: 'all', includeChains: true }).created).toEqual([
      'boston-pizza-ma',
      'chain-pizza',
    ]);
  });

  it('skips invalid rows without aborting (US-1 AC2)', () => {
    write([row({ slug: 'bad-one', phone: 'none' }), row()]);
    const report = runImport(opts);
    expect(report.created).toEqual(['ozias-pizza']);
    expect(report.invalid).toEqual([
      { slug: 'bad-one', issues: [expect.objectContaining({ field: 'phone' })] },
    ]);
    expect(formatReport(report)).toContain('- `bad-one` · `phone`:');
  });

  it('is idempotent: an unchanged re-run does not rewrite files (US-1 AC3)', () => {
    write([row()]);
    runImport(opts);
    const before = statSync(restaurantFile('ozias-pizza')).mtimeMs;
    const second = runImport({ ...opts, now: '2026-11-19T12:00:00Z' });
    expect(second.unchanged).toEqual(['ozias-pizza']);
    expect(statSync(restaurantFile('ozias-pizza')).mtimeMs).toBe(before);
  });

  it('updates a changed row and never touches brand.json', () => {
    write([row()]);
    runImport(opts);
    const brand = join(opts.contentDir, 'ozias-pizza', 'brand.json');
    writeFileSync(brand, '{ "template": "modern" }\n');
    write([row({ phone: '(450) 446-0000' })]);
    expect(runImport(opts).updated).toEqual(['ozias-pizza']);
    expect(readFileSync(brand, 'utf8')).toBe('{ "template": "modern" }\n');
    expect(readRestaurant('ozias-pizza')).toMatchObject({
      phone: '(450) 446-0000',
    });
  });

  it('keeps enrichment-owned fields once enriched (ADR-019)', () => {
    write([row()]);
    runImport(opts);
    const file = restaurantFile('ozias-pizza');
    const enriched = {
      ...readRestaurant('ozias-pizza'),
      cuisine: ['Pizza'],
      hours: [{ day: 'Sun', opens: '12:00', closes: '21:00' }],
      enrichedAt: '2026-11-18T13:00:00Z',
    };
    writeFileSync(file, JSON.stringify(enriched, null, 2));
    write([row({ phone: '(450) 446-0000' })]);
    runImport(opts);
    const after = readRestaurant('ozias-pizza');
    expect(after).toMatchObject({
      phone: '(450) 446-0000',
      cuisine: ['Pizza'],
      enrichedAt: '2026-11-18T13:00:00Z',
    });
    expect(after.hours).toEqual(enriched.hours);
  });

  it('leaves an enriched file untouched when nothing changed, whatever its key order', () => {
    write([row()]);
    runImport(opts);
    const file = restaurantFile('ozias-pizza');
    const { importedAt, ...rest } = readRestaurant('ozias-pizza');
    // Enrichment appends its fields after importedAt; the import builds them in schema order.
    writeFileSync(
      file,
      JSON.stringify({
        ...rest,
        importedAt,
        deliveryArea: { kind: 'circle', radiusKm: 10 },
        enrichedAt: '2026-11-18T13:00:00Z',
      }),
    );
    expect(runImport({ ...opts, now: '2026-11-20T00:00:00Z' }).unchanged).toEqual(['ozias-pizza']);
  });

  it('ignores an unreadable existing file and rewrites it', () => {
    write([row()]);
    mkdirSync(join(opts.contentDir, 'ozias-pizza'), { recursive: true });
    writeFileSync(restaurantFile('ozias-pizza'), '{"broken": true}');
    expect(runImport(opts).created).toEqual(['ozias-pizza']);
  });
});
