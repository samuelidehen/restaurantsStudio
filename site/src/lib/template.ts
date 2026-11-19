// Default template per cuisine (Gate 5, ADR-027). brand.json `template` always wins.
import type { Brand, Restaurant } from '@rdsf/schema';
import type { TemplateName } from './tokens.ts';

/** Classic for pizzerias and anything unlisted; Modern Bold for subs and burgers; Fresh Market for
 * lighter cuisines. */
const BY_CUISINE: Record<string, TemplateName> = {
  subs: 'modern',
  burgers: 'modern',
  greek: 'fresh',
  lebanese: 'fresh',
  indian: 'fresh',
  sushi: 'fresh',
  thai: 'fresh',
  vietnamese: 'fresh',
};

// The cuisine tags list nearly everything a casse-croûte sells (pizza first), so the name is the
// better signal of what the place is known for: "Dominic Sous-Marins" is a sub shop.
const BY_NAME: [RegExp, string][] = [
  [/sous-marins?|\bsubs?\b/i, 'subs'],
  [/burgers?/i, 'burgers'],
  [/sushi/i, 'sushi'],
  [/souvlaki|gyros?|\bgrecs?\b|greek/i, 'greek'],
];

/** The restaurant's main cuisine: from its name when that says, else its strongest tag. */
export function mainCuisine(restaurant: Pick<Restaurant, 'name' | 'cuisine'>): string | undefined {
  return BY_NAME.find(([re]) => re.test(restaurant.name))?.[1] ?? restaurant.cuisine[0];
}

export function siteTemplate(
  restaurant: Pick<Restaurant, 'name' | 'cuisine'>,
  brand: Pick<Brand, 'template'>,
): TemplateName {
  const cuisine = mainCuisine(restaurant);
  return brand.template ?? (cuisine ? BY_CUISINE[cuisine] : undefined) ?? 'classic';
}
