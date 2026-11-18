import type { Lang } from '../i18n/i18n.ts';

const formatters = new Map<string, Intl.NumberFormat>();

/** Integer cents → `15,49 $` (FR) or `$15.49` (EN), per constitution §4.3. */
export function formatCents(cents: number, lang: Lang, currency: 'CAD' | 'USD' = 'CAD'): string {
  if (!Number.isInteger(cents))
    throw new Error(`formatCents: ${String(cents)} is not integer cents`);
  const key = `${lang}-${currency}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(lang === 'fr' ? 'fr-CA' : 'en-CA', {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
    });
    formatters.set(key, f);
  }
  return f.format(cents / 100);
}

/** Percentage of an amount in cents, rounded half up to the cent. */
export const percentOf = (cents: number, percent: number): number =>
  Math.round((cents * percent) / 100);
