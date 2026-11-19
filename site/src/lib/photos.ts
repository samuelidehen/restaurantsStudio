// Which library photo illustrates a menu item, a section or the hero (ADR-029). Pure: the build
// passes in what the library holds. A name that matches no dish gets no photo, so a photo never
// shows the wrong food.
import { DISHES, normalizeName, SETTINGS, type Dish } from './dishes.ts';

const PIZZA_DISHES = DISHES.filter((d) => d.pizza);
const OTHER_DISHES = DISHES.filter((d) => !d.pizza);
/** Any pizza no specific dish covers. */
export const PIZZA_FALLBACK = 'pizza-all-dressed';
// Sides and extras sold in a pizza section ("Frites" under "Pizzas") are not pizzas.
const NOT_PIZZA =
  /frite|fries|poutine|salade|salad|ailes|wings|boisson|breuvage|liqueur|pepsi|eau\b|dessert|sauce|extra|garniture|topping|calzone|pain|sous-?marin/;

/** Dishes a section can hold variants of, and words that only fill them. */
const CONTAINERS = new Set(['sub', 'poutine', 'pita', 'burger', 'salad']);
const FILLINGS = new Set([
  'steak',
  'smoked-meat',
  'bbq-chicken',
  'souvlaki',
  'chicken-fingers',
  'fish',
]);

/** The dish named first: "Hamburger avec frites" is a burger, "Club + frites" a club. */
function firstMatch(text: string, dishes: Dish[], key: 'match' | 'weak'): string | undefined {
  let best: { id: string; at: number } | undefined;
  for (const d of dishes) {
    const at = d[key]?.exec(text)?.index;
    if (at !== undefined && (!best || at < best.at)) best = { id: d.id, at };
  }
  return best?.id;
}

const pizzaIn = (text: string) =>
  PIZZA_DISHES.find((d) => d.match.test(text))?.id ?? PIZZA_FALLBACK;

/**
 * The dish shown for a menu item: a clear dish word in its name, else its section's dish
 * ("Régulière" under "Poutines"), else a weaker hint in the name ("Italienne" → sub).
 */
export function dishForItem(name: string, section = ''): string | undefined {
  const n = normalizeName(name);
  const s = normalizeName(section);
  // "Steak" under "Sous-marins" is a steak sub, not a steak plate.
  const container = firstMatch(s, OTHER_DISHES, 'match');
  if (container && CONTAINERS.has(container)) {
    const own = firstMatch(n, OTHER_DISHES, 'match');
    if (!own || FILLINGS.has(own)) {
      const variant = firstMatch(`${s} ${n}`, OTHER_DISHES, 'match');
      return variant?.startsWith(`${container}-`) ? variant : container;
    }
  }
  if (
    /pizz/.test(n) ||
    (/pizz/.test(s) && !NOT_PIZZA.test(n) && !firstMatch(n, OTHER_DISHES, 'match'))
  )
    return pizzaIn(n);
  return (
    firstMatch(n, OTHER_DISHES, 'match') ??
    firstMatch(s, OTHER_DISHES, 'match') ??
    firstMatch(n, OTHER_DISHES, 'weak')
  );
}

/** The dish shown at the top of a menu section. */
export function dishForSection(section: string): string | undefined {
  const s = normalizeName(section);
  if (
    /pizz/.test(s) &&
    !firstMatch(s, OTHER_DISHES, 'match') &&
    !firstMatch(s, OTHER_DISHES, 'weak')
  )
    return pizzaIn(s);
  return firstMatch(s, OTHER_DISHES, 'match') ?? firstMatch(s, OTHER_DISHES, 'weak');
}

/** A small stable hash, so a restaurant always gets the same picks. */
export function hash(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ (c.codePointAt(0) ?? 0), 16777619);
  return h >>> 0;
}

/** The setting (0 or 1) a restaurant's photos use: all its dishes share one look. */
export const settingFor = (slug: string): number => hash(slug) % SETTINGS.length;

/**
 * Library file id for a dish in a restaurant: `pizza-pepperoni-1`. The `nth` time a dish shows on a
 * page it alternates between its photos, so a row of pizzas isn't one picture repeated.
 */
export const photoId = (dish: string, slug: string, nth = 0): string =>
  `${dish}-${String((settingFor(slug) + nth) % SETTINGS.length)}`;

/** The hero photo for a restaurant, among `count` heroes. */
export const heroId = (slug: string, count: number): string =>
  `hero-${String(hash(`hero:${slug}`) % count)}`;
