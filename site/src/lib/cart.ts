// Cart model shared by the item sheet, the cart and checkout. Pure functions only; persistence lives
// in islands/cart-store.ts. The cart holds menu choices, never customer details (ADR-016).
import * as z from 'zod/mini';

export const MAX_QTY = 20;
export const MAX_NOTES = 140;

const LocalizedText = z.object({ fr: z.string(), en: z.string() });

/** What the browser needs to configure an item; built at build time from menu.json. */
export interface SheetItem {
  id: string;
  name: { fr: string; en: string };
  description?: { fr: string; en: string };
  priceCents: number;
  options: {
    id: string;
    name: { fr: string; en: string };
    min: number;
    max: number;
    choices: { id: string; name: { fr: string; en: string }; priceDeltaCents: number }[];
  }[];
}

export const CartChoice = z.object({
  groupId: z.string(),
  choiceId: z.string(),
  name: LocalizedText,
  priceDeltaCents: z.int(),
});
export type CartChoice = z.infer<typeof CartChoice>;

export const CartLine = z.object({
  key: z.string(),
  itemId: z.string(),
  name: LocalizedText,
  baseCents: z.int().check(z.nonnegative()),
  choices: z.array(CartChoice),
  qty: z.int().check(z.gte(1), z.lte(MAX_QTY)),
  notes: z.optional(z.string().check(z.maxLength(MAX_NOTES))),
});
export type CartLine = z.infer<typeof CartLine>;

export const StoredCart = z.object({ v: z.literal(1), lines: z.array(CartLine) });

/** Selected choice ids per option group. */
export type Selection = Record<string, string[]>;

/** Pre-selects the first choice of every required single-choice group (e.g. the smallest size). */
export function defaultSelection(item: SheetItem): Selection {
  return Object.fromEntries(
    item.options.map((g) => [
      g.id,
      g.min >= 1 && g.max === 1 && g.choices[0] ? [g.choices[0].id] : [],
    ]),
  );
}

/** Toggles a choice, respecting the group's max: a single-choice group swaps, a full group refuses. */
export function toggleChoice(
  item: SheetItem,
  sel: Selection,
  groupId: string,
  choiceId: string,
): Selection {
  const group = item.options.find((g) => g.id === groupId);
  if (!group) return sel;
  const current = sel[groupId] ?? [];
  let next: string[];
  if (current.includes(choiceId))
    next = group.min === 1 && group.max === 1 ? current : current.filter((c) => c !== choiceId);
  else if (group.max === 1) next = [choiceId];
  else if (current.length >= group.max) next = current;
  else next = [...current, choiceId];
  return { ...sel, [groupId]: next };
}

/** Groups whose minimum isn't met yet. */
export const missingGroups = (item: SheetItem, sel: Selection): string[] =>
  item.options.filter((g) => (sel[g.id]?.length ?? 0) < g.min).map((g) => g.id);

export function selectedChoices(item: SheetItem, sel: Selection): CartChoice[] {
  return item.options.flatMap((g) =>
    g.choices
      .filter((c) => sel[g.id]?.includes(c.id))
      .map((c) => ({
        groupId: g.id,
        choiceId: c.id,
        name: c.name,
        priceDeltaCents: c.priceDeltaCents,
      })),
  );
}

export const unitCents = (line: Pick<CartLine, 'baseCents' | 'choices'>): number =>
  Math.max(0, line.baseCents + line.choices.reduce((n, c) => n + c.priceDeltaCents, 0));

export const lineCents = (line: CartLine): number => unitCents(line) * line.qty;

/** Same item, same choices and same notes → same line, so adding it again bumps the quantity. */
export const lineKey = (itemId: string, choices: CartChoice[], notes = ''): string =>
  [
    itemId,
    ...choices.map((c) => `${c.groupId}:${c.choiceId}`).sort(),
    notes.trim().toLowerCase(),
  ].join('|');

export function buildLine(item: SheetItem, sel: Selection, qty: number, notes: string): CartLine {
  const missing = missingGroups(item, sel);
  if (missing.length) throw new Error(`buildLine: ${item.id} is missing ${missing.join(', ')}`);
  const choices = selectedChoices(item, sel);
  const trimmed = notes.trim().slice(0, MAX_NOTES);
  return {
    key: lineKey(item.id, choices, trimmed),
    itemId: item.id,
    name: item.name,
    baseCents: item.priceCents,
    choices,
    qty: Math.min(MAX_QTY, Math.max(1, Math.round(qty))),
    ...(trimmed ? { notes: trimmed } : {}),
  };
}

/** Adds a line, merging with an identical one (quantities capped at MAX_QTY). */
export function addLine(lines: CartLine[], line: CartLine): CartLine[] {
  const existing = lines.find((l) => l.key === line.key);
  if (!existing) return [...lines, line];
  return lines.map((l) =>
    l === existing ? { ...l, qty: Math.min(MAX_QTY, l.qty + line.qty) } : l,
  );
}

export function setQty(lines: CartLine[], key: string, qty: number): CartLine[] {
  if (qty < 1) return lines.filter((l) => l.key !== key);
  return lines.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, Math.round(qty)) } : l));
}

/** Reads a stored cart; anything malformed or from an older format is dropped, never trusted. */
export function parseStoredCart(raw: string | null): CartLine[] {
  if (!raw) return [];
  try {
    const parsed = StoredCart.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.lines : [];
  } catch {
    return [];
  }
}

export const serializeCart = (lines: CartLine[]): string => JSON.stringify({ v: 1, lines });
