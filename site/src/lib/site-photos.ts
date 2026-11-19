// The library photos for this build's restaurant (ADR-029): content/photos/ through astro:assets,
// matched by photos.ts. Every lookup returns undefined when brand.json has `photos: false` or the
// photo isn't in the library yet.
import type { ImageMetadata } from 'astro';
import { dishForItem, dishForSection, heroId, photoId } from './photos';
import { getSite } from './site';

export interface Photo {
  src: ImageMetadata;
  alt: { fr: string; en: string };
}

const files = import.meta.glob<{ default: ImageMetadata }>('../../../content/photos/*.webp', {
  eager: true,
});
const libraries = import.meta.glob<Record<string, { alt: { fr: string; en: string } }>>(
  '../../../content/photos/library.json',
  { eager: true, import: 'default' },
);
const library = Object.values(libraries)[0] ?? {};
const byId = new Map(
  Object.entries(files).map(([path, mod]) => [path.replace(/^.*\/|\.webp$/g, ''), mod.default]),
);
const heroCount = [...byId.keys()].filter((id) => id.startsWith('hero-')).length;

function photo(id: string | undefined): Photo | undefined {
  const { brand } = getSite();
  const src = id && brand.photos ? byId.get(id) : undefined;
  const alt = id ? library[id]?.alt : undefined;
  return src && alt ? { src, alt } : undefined;
}

/** Photos for a page's items: a dish seen again gets its other photo (photoId's `nth`). */
export function itemPhotos(): (name: string, section: string) => Photo | undefined {
  const seen = new Map<string, number>();
  return (name, section) => {
    const dish = dishForItem(name, section);
    if (!dish) return undefined;
    const nth = seen.get(dish) ?? 0;
    seen.set(dish, nth + 1);
    return photo(photoId(dish, getSite().restaurant.slug, nth));
  };
}

export function sectionPhoto(section: string): Photo | undefined {
  const dish = dishForSection(section);
  return dish ? photo(photoId(dish, getSite().restaurant.slug)) : undefined;
}

export function heroPhoto(): Photo | undefined {
  const { brand, restaurant } = getSite();
  if (brand.hero && byId.has(brand.hero)) return photo(brand.hero);
  return heroCount ? photo(heroId(restaurant.slug, heroCount)) : undefined;
}

/** Per page path: the deferred photos whose sources Photo.astro already wrote (once per page). */
export const sentPhotoSets: Record<string, Set<string>> = {};
