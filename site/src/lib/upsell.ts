import type { Brand, Item, Menu } from '@rdsf/schema';
import type { SheetItem } from './cart.ts';

/** Add-on kinds, in the order they're offered: what most orders are missing comes first. */
const KINDS: RegExp[] = [
  /breuvage|boisson|drink|beverage|soda|liqueur|jus|juice/i,
  /dessert|g[aâ]teau|cake|beigne|donut|cookie|biscuit/i,
  /frite|fries|accompagnement|side|casse-cro[uû]te|snack|b[aâ]tonnet|stick|rondelle|onion ring/i,
  /salade|salad/i,
  /poutine/i,
];
const NOT_ADD_ON = /combo|trio|sp[eé]cial|special|famil/i;

const oneTap = (i: Item): i is Item & { priceCents: number } =>
  i.priceCents !== null &&
  !i.flags.includes('missing-price') &&
  i.options.every((g) => g.min === 0);

const toSheetItem = (i: Item & { priceCents: number }): SheetItem => ({
  id: i.id,
  name: i.name,
  ...(i.description ? { description: i.description } : {}),
  priceCents: i.priceCents,
  options: [],
});

/**
 * "Complete your meal" candidates (US-5 AC1): items from drink, dessert and side sections that can be
 * added in one tap (a price and no required options). `brand.json` `upsellSections` replaces the
 * guess with an explicit list. Kinds are interleaved for variety, cheapest first within each.
 */
export function upsellCandidates(
  menu: Menu,
  brand: Pick<Brand, 'upsellSections'>,
  limit = 8,
): SheetItem[] {
  const groups: (Item & { priceCents: number })[][] = brand.upsellSections?.length
    ? brand.upsellSections.map(
        (id) => menu.sections.find((s) => s.id === id)?.items.filter(oneTap) ?? [],
      )
    : KINDS.map((kind) =>
        menu.sections
          .filter(
            (s) =>
              kind.test(`${s.name.fr} ${s.name.en}`) &&
              !NOT_ADD_ON.test(`${s.name.fr} ${s.name.en}`),
          )
          .flatMap((s) => s.items.filter(oneTap)),
      );
  const queues = groups.map((g) => [...g].sort((a, b) => a.priceCents - b.priceCents));
  const picks: SheetItem[] = [];
  const seen = new Set<string>();
  while (picks.length < limit && queues.some((q) => q.length)) {
    for (const q of queues) {
      const next = q.shift();
      if (next && !seen.has(next.id) && picks.length < limit) {
        seen.add(next.id);
        picks.push(toSheetItem(next));
      }
    }
  }
  return picks;
}
