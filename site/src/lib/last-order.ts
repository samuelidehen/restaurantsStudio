// "Reorder your last order" (US-5 AC4). Local storage keeps the last order's menu lines only:
// item ids, choices, quantities and notes, never customer details (ADR-016).
import * as z from 'zod/mini';
import { buildLine, CartLine, missingGroups, type Selection, type SheetItem } from './cart.ts';

export const lastOrderKey = (slug: string): string => `rdsf-last-order:${slug}`;

const StoredLastOrder = z.object({
  v: z.literal(1),
  savedAt: z.string(),
  lines: z.array(CartLine),
});
export type LastOrder = z.infer<typeof StoredLastOrder>;

export const serializeLastOrder = (lines: CartLine[], now: Date): string =>
  JSON.stringify({ v: 1, savedAt: now.toISOString(), lines });

export function parseLastOrder(raw: string | null): LastOrder | undefined {
  if (!raw) return undefined;
  try {
    const parsed = StoredLastOrder.safeParse(JSON.parse(raw));
    return parsed.success && parsed.data.lines.length ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Rebuilds saved lines against today's menu: current prices, current option prices. A line whose
 * item or choices no longer exist (or that now misses a required choice) is dropped, not guessed.
 */
export function refreshLines(lines: CartLine[], items: Record<string, SheetItem>): CartLine[] {
  return lines.flatMap((line) => {
    const item = items[line.itemId];
    if (!item) return [];
    const sel: Selection = Object.fromEntries(item.options.map((g) => [g.id, [] as string[]]));
    for (const c of line.choices) {
      const group = item.options.find((g) => g.id === c.groupId);
      if (!group?.choices.some((x) => x.id === c.choiceId)) return [];
      sel[c.groupId] = [...(sel[c.groupId] ?? []), c.choiceId];
    }
    if (missingGroups(item, sel).length) return [];
    return [buildLine(item, sel, line.qty, line.notes ?? '')];
  });
}
