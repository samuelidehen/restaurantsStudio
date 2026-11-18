/**
 * Item count from a stored cart, for the header badge on every page. Deliberately free of zod so
 * pages without a cart island stay tiny; anything unexpected counts as 0. The cart itself is
 * validated by `parseStoredCart` before use.
 */
export function countStoredItems(raw: string | null): number {
  if (!raw) return 0;
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null || (data as { v?: unknown }).v !== 1) return 0;
    const lines = (data as { lines?: unknown }).lines;
    if (!Array.isArray(lines)) return 0;
    return lines.reduce<number>((n, l: unknown) => {
      const qty = typeof l === 'object' && l !== null ? (l as { qty?: unknown }).qty : undefined;
      return (
        n + (typeof qty === 'number' && Number.isInteger(qty) && qty > 0 && qty <= 20 ? qty : 0)
      );
    }, 0);
  } catch {
    return 0;
  }
}
