// Cart model shared by the item sheet, the cart and checkout. Pure functions only; persistence lives
// in islands/cart-store.ts. The cart holds menu choices, never customer details (ADR-016).
import * as z from 'zod/mini';
import { percentOf } from './money';
import { computeTaxes, type TaxLine } from './tax';

export const MAX_QTY = 20;
export const MAX_NOTES = 140;

const LocalizedText = z.object({ fr: z.string(), en: z.string() });

/** What the browser needs to configure an item; built at build time from menu.json. */
export interface SheetItem {
  id: string;
  name: { fr: string; en: string };
  description?: { fr: string; en: string };
  priceCents: number;
  /** Optimized library photo URL (ADR-029). */
  photo?: string;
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

export const StoredCart = z.object({
  v: z.literal(1),
  lines: z.array(CartLine),
  fulfilment: z.optional(z.enum(['pickup', 'delivery'])),
});

export interface CartState {
  lines: CartLine[];
  fulfilment: 'pickup' | 'delivery';
}

export const EMPTY_CART: CartState = { lines: [], fulfilment: 'delivery' };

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
export function parseStoredCart(raw: string | null): CartState {
  if (!raw) return EMPTY_CART;
  try {
    const parsed = StoredCart.safeParse(JSON.parse(raw));
    return parsed.success
      ? { lines: parsed.data.lines, fulfilment: parsed.data.fulfilment ?? 'delivery' }
      : EMPTY_CART;
  } catch {
    return EMPTY_CART;
  }
}

export const serializeCart = (state: CartState): string => JSON.stringify({ v: 1, ...state });

export type Fulfilment = CartState['fulfilment'];
export type Tip = { kind: 'percent'; percent: number } | { kind: 'amount'; cents: number };
export const TIP_PERCENTS = [0, 10, 15, 18] as const;

export interface TotalsInput {
  lines: CartLine[];
  fulfilment: Fulfilment;
  /** The restaurant's online offer (e.g. 10% off), applied to the food subtotal. */
  percentOff?: number | undefined;
  deliveryFeeCents: number;
  freeDeliveryOverCents: number;
  tip?: Tip;
  region: string;
}

export interface Totals {
  subtotalCents: number;
  discountCents: number;
  deliveryCents: number;
  /** How much more food unlocks free delivery; 0 once reached (shown by the T032 progress bar). */
  freeDeliveryRemainingCents: number;
  taxes: TaxLine[];
  tipCents: number;
  totalCents: number;
}

/**
 * Order totals, all in integer cents:
 * - the discount is a percentage of the food subtotal;
 * - the delivery fee is waived once the food subtotal (before the discount, as the diner sees it)
 *   reaches the threshold;
 * - taxes apply to discounted food plus the delivery fee (both are taxable in Québec);
 * - the tip is a percentage of discounted food, or a fixed amount, and is never taxed.
 */
export function computeTotals(input: TotalsInput): Totals {
  const subtotalCents = input.lines.reduce((n, l) => n + lineCents(l), 0);
  const discountCents = input.percentOff ? percentOf(subtotalCents, input.percentOff) : 0;
  const food = subtotalCents - discountCents;
  const delivery = input.fulfilment === 'delivery' && subtotalCents > 0;
  const freeDelivery = subtotalCents >= input.freeDeliveryOverCents;
  const deliveryCents = delivery && !freeDelivery ? input.deliveryFeeCents : 0;
  const taxes = subtotalCents > 0 ? computeTaxes(food + deliveryCents, input.region) : [];
  const tip = input.tip ?? { kind: 'percent', percent: 0 };
  const tipCents =
    subtotalCents === 0
      ? 0
      : tip.kind === 'percent'
        ? percentOf(food, tip.percent)
        : Math.max(0, tip.cents);
  return {
    subtotalCents,
    discountCents,
    deliveryCents,
    freeDeliveryRemainingCents: delivery
      ? Math.max(0, input.freeDeliveryOverCents - subtotalCents)
      : 0,
    taxes,
    tipCents,
    totalCents: food + deliveryCents + taxes.reduce((n, t) => n + t.cents, 0) + tipCents,
  };
}
