import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  Brand,
  Menu,
  Restaurant,
  parseOrThrow,
  type Brand as BrandT,
  type Menu as MenuT,
  type Restaurant as RestaurantT,
} from '@rdsf/schema';

export interface SiteData {
  restaurant: RestaurantT;
  menu: MenuT;
  brand: BrandT;
}

const readJson = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'));

/** Loads and validates one restaurant's data; invalid data fails the build naming slug and field. */
export function loadSiteData(
  slug: string,
  contentDir = process.env['CONTENT_DIR'] ?? '../content/restaurants',
): SiteData {
  const dir = resolve(join(contentDir, slug));
  const file = (name: string) => join(dir, name);
  if (!existsSync(file('menu.json'))) {
    throw new Error(
      `${slug}: no menu.json. Run pnpm data:fetch ${slug} && pnpm data:parse ${slug}`,
    );
  }
  return {
    restaurant: parseOrThrow(Restaurant, readJson(file('restaurant.json')), {
      slug,
      file: 'restaurant.json',
    }),
    menu: parseOrThrow(Menu, readJson(file('menu.json')), { slug, file: 'menu.json' }),
    brand: parseOrThrow(Brand, existsSync(file('brand.json')) ? readJson(file('brand.json')) : {}, {
      slug,
      file: 'brand.json',
    }),
  };
}

/** The downloaded logo (T017), if any: assets/logo.{png,jpg,jpeg,webp}. */
export function logoPath(
  slug: string,
  contentDir = process.env['CONTENT_DIR'] ?? '../content/restaurants',
): string | undefined {
  const dir = resolve(join(contentDir, slug, 'assets'));
  return ['png', 'jpg', 'jpeg', 'webp']
    .map((ext) => join(dir, `logo.${ext}`))
    .find((f) => existsSync(f));
}
