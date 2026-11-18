import type { Localized } from '@rdsf/schema';
import { percentOf } from './money.ts';

export interface TaxRate {
  id: string;
  label: Localized;
  percent: number;
}

/**
 * Sales tax on restaurant meals by province/state. Québec: GST 5% + QST 9.975%, both on the
 * pre-tax amount (constitution §4.3). Other regions are configurable here; unknown regions get none.
 */
export const TAX_RATES: Record<string, TaxRate[]> = {
  QC: [
    { id: 'gst', label: { fr: 'TPS', en: 'GST' }, percent: 5 },
    { id: 'qst', label: { fr: 'TVQ', en: 'QST' }, percent: 9.975 },
  ],
  ON: [{ id: 'hst', label: { fr: 'TVH', en: 'HST' }, percent: 13 }],
};

export interface TaxLine {
  id: string;
  label: Localized;
  percent: number;
  cents: number;
}

/** Each tax is rounded separately, as on a Québec receipt. `taxableCents` is after discounts. */
export function computeTaxes(taxableCents: number, region: string): TaxLine[] {
  return (TAX_RATES[region] ?? []).map((rate) => ({
    ...rate,
    cents: percentOf(Math.max(0, taxableCents), rate.percent),
  }));
}
