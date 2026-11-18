import type { Totals } from '../lib/cart';
import { formatCents } from '../lib/money';
import type { Lang } from '../i18n/i18n';

interface Props {
  lang: Lang;
  currency: 'CAD' | 'USD';
  totals: Totals;
  thresholdCents: number;
  messages: { left: string; done: string };
}

/** "Add 6,50 $ for free delivery" with a progress bar (US-5 AC3). Delivery orders only. */
export default function FreeDeliveryBar({
  lang,
  currency,
  totals,
  thresholdCents,
  messages: m,
}: Props) {
  if (thresholdCents <= 0 || totals.subtotalCents === 0) return null;
  const left = totals.freeDeliveryRemainingCents;
  const pct = Math.min(100, Math.round((totals.subtotalCents / thresholdCents) * 100));
  return (
    <div
      class="rounded-2xl bg-[var(--color-surface)] p-4 shadow-sm ring-1 ring-black/5"
      data-testid="free-delivery"
    >
      <p aria-live="polite" class={`font-semibold ${left === 0 ? 'text-[var(--color-open)]' : ''}`}>
        {left === 0 ? m.done : m.left.replace('{amount}', formatCents(left, lang, currency))}
      </p>
      <div aria-hidden="true" class="mt-2 h-2.5 overflow-hidden rounded-full bg-black/10">
        <div
          class={`h-full rounded-full transition-[width] duration-300 ${left === 0 ? 'bg-[var(--color-open)]' : 'bg-primary'}`}
          style={{ width: `${String(pct)}%` }}
        />
      </div>
    </div>
  );
}
