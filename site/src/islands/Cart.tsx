import { useEffect, useState } from 'preact/hooks';
import { computeTotals, lineCents, unitCents } from '../lib/cart';
import { formatCents } from '../lib/money';
import type { Lang } from '../i18n/i18n';
import { cart, setFulfilment, updateQty } from './cart-store';

export interface CartMessages {
  empty: string;
  browse: string;
  fulfilment: string;
  delivery: string;
  pickup: string;
  remove: string;
  decrease: string;
  increase: string;
  qtyOf: string;
  notes: string;
  summary: string;
  subtotal: string;
  discount: string;
  deliveryFee: string;
  free: string;
  total: string;
  tipNext: string;
  checkout: string;
  continue: string;
  items: string;
}

export interface Pricing {
  percentOff?: number;
  deliveryFeeCents: number;
  freeDeliveryOverCents: number;
  region: string;
  /** Tax labels by id, e.g. { gst: 'TPS', qst: 'TVQ' }. */
  taxLabels: Record<string, string>;
}

interface Props {
  lang: Lang;
  currency: 'CAD' | 'USD';
  messages: CartMessages;
  pricing: Pricing;
  menuHref: string;
  checkoutHref: string;
}

const fill = (tpl: string, params: Record<string, string | number>): string =>
  tpl.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? ''));

export default function Cart({
  lang,
  currency,
  messages: m,
  pricing,
  menuHref,
  checkoutHref,
}: Props) {
  // The build renders a same-sized placeholder; the stored cart only exists in the browser.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
  }, []);
  const { lines, fulfilment } = cart.value;
  const money = (cents: number) => formatCents(cents, lang, currency);
  const totals = computeTotals({ lines, fulfilment, ...pricing });

  if (!ready) {
    return (
      <div
        aria-hidden="true"
        class="min-h-44 rounded-2xl bg-[var(--color-surface)] shadow-sm ring-1 ring-black/5"
      />
    );
  }

  if (lines.length === 0) {
    return (
      <div
        class="min-h-44 rounded-2xl bg-[var(--color-surface)] p-8 text-center shadow-sm ring-1 ring-black/5"
        data-testid="cart-empty"
      >
        <p class="text-lg">{m.empty}</p>
        <a
          href={menuHref}
          class="mt-4 inline-flex min-h-12 items-center rounded-full bg-primary px-6 font-semibold text-white"
        >
          {m.browse}
        </a>
      </div>
    );
  }

  return (
    <div class="grid gap-6 md:grid-cols-[1fr_22rem] md:items-start">
      <div class="space-y-4">
        <fieldset class="rounded-2xl bg-[var(--color-surface)] p-2 shadow-sm ring-1 ring-black/5">
          <legend class="sr-only">{m.fulfilment}</legend>
          <div class="grid grid-cols-2 gap-2">
            {(['delivery', 'pickup'] as const).map((f) => (
              <label
                key={f}
                class={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary ${
                  fulfilment === f ? 'bg-primary text-white' : 'hover:bg-black/5'
                }`}
              >
                <input
                  type="radio"
                  name="fulfilment"
                  value={f}
                  checked={fulfilment === f}
                  onChange={() => {
                    setFulfilment(f);
                  }}
                  class="sr-only"
                />
                {f === 'delivery' ? m.delivery : m.pickup}
              </label>
            ))}
          </div>
        </fieldset>

        <section aria-label={m.items}>
          <ul class="divide-y divide-black/10 rounded-2xl bg-[var(--color-surface)] shadow-sm ring-1 ring-black/5">
            {lines.map((line) => {
              const name = line.name[lang];
              return (
                <li key={line.key} class="flex gap-4 p-4" data-cart-line={line.itemId}>
                  <div class="min-w-0 flex-1">
                    <p class="font-semibold">{name}</p>
                    {line.choices.length > 0 && (
                      <p class="text-sm text-[var(--color-muted)]">
                        {line.choices.map((c) => c.name[lang]).join(', ')}
                      </p>
                    )}
                    {line.notes && (
                      <p class="text-sm text-[var(--color-muted)] italic">
                        {fill(m.notes, { notes: line.notes })}
                      </p>
                    )}
                    <p class="mt-1 text-sm text-[var(--color-muted)]">{money(unitCents(line))}</p>
                    <div
                      role="group"
                      aria-label={fill(m.qtyOf, { item: name })}
                      class="mt-2 inline-flex items-center rounded-full border border-black/15"
                    >
                      <button
                        type="button"
                        aria-label={
                          line.qty === 1
                            ? fill(m.remove, { item: name })
                            : fill(m.decrease, { item: name })
                        }
                        onClick={() => {
                          updateQty(line.key, line.qty - 1);
                        }}
                        class="grid size-11 place-items-center text-xl"
                      >
                        {line.qty === 1 ? (
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            class="size-5"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                          >
                            <path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13" />
                          </svg>
                        ) : (
                          '−'
                        )}
                      </button>
                      <output class="w-8 text-center font-semibold">{line.qty}</output>
                      <button
                        type="button"
                        aria-label={fill(m.increase, { item: name })}
                        disabled={line.qty >= 20}
                        onClick={() => {
                          updateQty(line.key, line.qty + 1);
                        }}
                        class="grid size-11 place-items-center text-xl disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <p class="shrink-0 font-semibold">{money(lineCents(line))}</p>
                </li>
              );
            })}
          </ul>
        </section>
        <a
          href={menuHref}
          class="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4"
        >
          {m.continue}
        </a>
      </div>

      <section
        aria-labelledby="cart-summary"
        class="rounded-2xl bg-[var(--color-surface)] p-5 shadow-sm ring-1 ring-black/5 md:sticky md:top-20"
      >
        <h2 id="cart-summary" class="font-display text-xl font-bold">
          {m.summary}
        </h2>
        <dl class="mt-4 space-y-2" data-testid="cart-totals">
          <div class="flex justify-between">
            <dt>{m.subtotal}</dt>
            <dd>{money(totals.subtotalCents)}</dd>
          </div>
          {totals.discountCents > 0 && (
            <div class="flex justify-between gap-4 text-[var(--color-open)]">
              <dt>
                {fill(m.discount, { percent: (pricing.percentOff ?? 0).toLocaleString(lang) })}
              </dt>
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
          <div class="flex justify-between border-t border-black/10 pt-3 text-lg font-bold">
            <dt>{m.total}</dt>
            <dd data-testid="cart-total">{money(totals.totalCents)}</dd>
          </div>
        </dl>
        <p class="mt-3 text-sm text-[var(--color-muted)]">{m.tipNext}</p>
        <a
          href={checkoutHref}
          class="mt-4 flex min-h-12 items-center justify-center rounded-full bg-primary px-6 font-semibold text-white"
        >
          {m.checkout}
        </a>
      </section>
    </div>
  );
}
