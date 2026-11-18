/**
 * Price text → integer cents. Handles `$15.49`, `15,49 $` and `$1,234.56`.
 * Returns `null` for text with no recognisable amount.
 */
export function parsePriceCents(text: string): number | null {
  const m = /(\d[\d\s.,]*)/.exec(text.replace(/\u00a0/g, ' '));
  if (!m?.[1]) return null;
  const raw = m[1].replace(/\s/g, '').replace(/[.,]$/, '');
  const decimal = /[.,](\d{2})$/.exec(raw);
  const whole = (decimal ? raw.slice(0, -3) : raw).replace(/[.,]/g, '');
  if (!/^\d+$/.test(whole)) return null;
  return Number(whole) * 100 + (decimal?.[1] ? Number(decimal[1]) : 0);
}
