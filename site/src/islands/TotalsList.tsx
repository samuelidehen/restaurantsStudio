import type { Fulfilment, Totals } from '../lib/cart';
import { formatCents } from '../lib/money';
import type { Lang } from '../i18n/i18n';
import type { Pricing } from '../lib/pricing';

export interface TotalsMessages {
  subtotal: string;
  discount: string;
  deliveryFee: string;
  free: string;
  tip: string;
  total: string;
}

interface Props {
  lang: Lang;
  currency: 'CAD' | 'USD';
  totals: Totals;
  fulfilment: Fulfilment;
  pricing: Pricing;
  messages: TotalsMessages;
  showTip?: boolean;
  testId: string;
}

/** Subtotal → discount → delivery → taxes → (tip) → total, shared by the cart and checkout. */
export default function TotalsList({
  lang,
  currency,
  totals,
  fulfilment,
  pricing,
  messages: m,
  showTip = false,
  testId,
}: Props) {
  const money = (cents: number) => formatCents(cents, lang, currency);
  return (
    <dl class="space-y-2" data-testid={testId}>
      <div class="flex justify-between">
        <dt>{m.subtotal}</dt>
        <dd>{money(totals.subtotalCents)}</dd>
      </div>
      {totals.discountCents > 0 && (
        <div class="flex justify-between gap-4 text-[var(--color-open)]">
          <dt>{m.discount.replace('{percent}', (pricing.percentOff ?? 0).toLocaleString(lang))}</dt>
          <dd class="shrink-0">−{money(totals.discountCents)}</dd>
        </div>
      )}
      {fulfilment === 'delivery' && (
        <div class="flex justify-between">
          <dt>{m.deliveryFee}</dt>
          <dd>{totals.deliveryCents === 0 ? m.free : money(totals.deliveryCents)}</dd>
        </div>
      )}
      {totals.taxes.map((tax) => (
        <div key={tax.id} class="flex justify-between text-[var(--color-muted)]">
          <dt>{pricing.taxLabels[tax.id] ?? tax.id}</dt>
          <dd>{money(tax.cents)}</dd>
        </div>
      ))}
      {showTip && (
        <div class="flex justify-between">
          <dt>{m.tip}</dt>
          <dd>{money(totals.tipCents)}</dd>
        </div>
      )}
      <div class="flex justify-between border-t border-black/10 pt-3 text-lg font-bold">
        <dt>{m.total}</dt>
        <dd data-testid={`${testId}-total`}>{money(totals.totalCents)}</dd>
      </div>
    </dl>
  );
}
