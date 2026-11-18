import type { Menu, Restaurant } from '@rdsf/schema';
import { isMessageKey, t, type Lang } from '../i18n/i18n.ts';
import { joinList } from './format.ts';

/** "pizza, Greek food and poutine" from the cuisine tags (the 3 strongest with a translation). */
export function cuisineList(
  restaurant: Pick<Restaurant, 'cuisine'>,
  lang: Lang,
): string | undefined {
  const names = restaurant.cuisine
    .map((c) => `cuisine.${c}`)
    .filter(isMessageKey)
    .slice(0, 3)
    .map((k) => t(lang, k));
  return names.length ? joinList(names, lang) : undefined;
}

const GROUP_SECTIONS =
  /famil|party|f[eê]te|combo|trio|platter|plateau|assiette|2 (?:pour|for) 1|special|spécial/i;

/** Menu sections that suit a group order, for the catering page. */
export const groupSections = (menu: Menu, limit = 6): Menu['sections'] =>
  menu.sections.filter((s) => GROUP_SECTIONS.test(`${s.name.fr} ${s.name.en}`)).slice(0, limit);
