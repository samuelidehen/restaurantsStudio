import type { Menu, Restaurant } from '@rdsf/schema';
import { isMessageKey, t, type Lang } from '../i18n/i18n.ts';
import { capitalize, joinList } from './format.ts';

/** Translated cuisine names, strongest first (only tags the catalogs know). */
export const cuisineNames = (
  restaurant: Pick<Restaurant, 'cuisine'>,
  lang: Lang,
  limit = 3,
): string[] =>
  restaurant.cuisine
    .map((c) => `cuisine.${c}`)
    .filter(isMessageKey)
    .slice(0, limit)
    .map((k) => t(lang, k));

/** "pizza, Greek food and poutine" from the cuisine tags (the 3 strongest with a translation). */
export function cuisineList(
  restaurant: Pick<Restaurant, 'cuisine'>,
  lang: Lang,
): string | undefined {
  const names = cuisineNames(restaurant, lang);
  return names.length ? joinList(names, lang) : undefined;
}

/** Local-SEO home title (US-6 AC2): "Pizza livraison Otterburn Park | Ozias Pizza". */
export function homeTitle(
  restaurant: Pick<Restaurant, 'cuisine' | 'name' | 'address'>,
  lang: Lang,
): string {
  const [cuisine] = cuisineNames(restaurant, lang, 1);
  const params = { restaurant: restaurant.name, city: restaurant.address.city };
  return cuisine
    ? t(lang, 'home.title', { ...params, cuisine: capitalize(cuisine) })
    : t(lang, 'home.titlePlain', params);
}

const GROUP_SECTIONS =
  /famil|party|f[eê]te|combo|trio|platter|plateau|assiette|2 (?:pour|for) 1|special|spécial/i;

/** Menu sections that suit a group order, for the catering page. */
export const groupSections = (menu: Menu, limit = 6): Menu['sections'] =>
  menu.sections.filter((s) => GROUP_SECTIONS.test(`${s.name.fr} ${s.name.en}`)).slice(0, limit);
