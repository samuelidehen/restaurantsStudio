import { OrderPayload, type HoursInterval } from '@rdsf/schema';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { computeTotals, TIP_PERCENTS } from '../lib/cart';
import {
  buildOrder,
  EMPTY_FORM,
  FIELD_ORDER,
  validateCheckout,
  type CheckoutError,
  type CheckoutField,
  type CheckoutForm,
} from '../lib/checkout';
import { confirmationKey, toConfirmation } from '../lib/confirmation';
import { lastOrderKey, serializeLastOrder } from '../lib/last-order';
import { checkPostal, type Lookup } from '../lib/delivery-check';
import { formatTime } from '../lib/format';
import type { DeliveryZone, LatLng } from '../lib/geo';
import { formatCents } from '../lib/money';
import { DemoSubmitter, type OrderSubmitter } from '../lib/order-submitter';
import type { Pricing } from '../lib/pricing';
import { PREP_MINUTES, slotPlan, type Slot } from '../lib/slots';
import type { Lang } from '../i18n/i18n';
import { cart, clearCart, setFulfilment } from './cart-store';
import FreeDeliveryBar from './FreeDeliveryBar';
import TotalsList, { type TotalsMessages } from './TotalsList';

/** Catalog keys under `checkout.` the island needs; the page passes their raw strings. */
export const CHECKOUT_KEYS = [
  'mode',
  'address',
  'street',
  'unit',
  'postal',
  'instructions',
  'zoneIn',
  'zoneOut',
  'zoneUnknown',
  'switchPickup',
  'when',
  'whenLabel',
  'asap',
  'today',
  'tomorrow',
  'chooseTime',
  'noSlots',
  'closedNow',
  'contact',
  'name',
  'phone',
  'email',
  'contactHint',
  'tip',
  'tipNone',
  'tipOther',
  'tipAmount',
  'payment',
  'payOnline',
  'payOnlineHint',
  'payInPerson.delivery',
  'payInPerson.pickup',
  'marketing',
  'summary',
  'edit',
  'place',
  'placing',
  'terms',
  'termsLink',
  'privacyLink',
  'demoNote',
  'errors',
  'failed',
] as const;
export type CheckoutMessages = Record<(typeof CHECKOUT_KEYS)[number], string> & {
  modeDelivery: string;
  modePickup: string;
  days: Record<string, string>;
  fieldErrors: {
    required: string;
    phone: string;
    email: string;
    postal: string;
    outOfZone: string;
    when: string;
  };
  empty: string;
  browse: string;
  freeDeliveryLeft: string;
  freeDeliveryDone: string;
};

interface Props {
  lang: Lang;
  slug: string;
  currency: 'CAD' | 'USD';
  phone: string;
  restaurant: string;
  messages: CheckoutMessages;
  totalsMessages: TotalsMessages;
  pricing: Pricing;
  hours: HoursInterval[];
  zone: DeliveryZone;
  origin: LatLng;
  lookup: Lookup;
  links: { menu: string; cart: string; confirmation: string; terms: string; privacy: string };
}

const fill = (tpl: string, params: Record<string, string | number>): string =>
  tpl.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? ''));

const submitter: OrderSubmitter = new DemoSubmitter();

const inputClass =
  'mt-1 block min-h-12 w-full rounded-xl border border-black/20 bg-white px-3 text-base aria-[invalid=true]:border-primary aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-primary';
const cardClass = 'rounded-2xl bg-[var(--color-surface)] p-5 shadow-sm ring-1 ring-black/5';

export default function Checkout(props: Props) {
  const { lang, currency, messages: m, pricing, links } = props;
  const [ready, setReady] = useState(false);
  const [form, setForm] = useState<CheckoutForm>(EMPTY_FORM);
  const [submitted, setSubmitted] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [customTip, setCustomTip] = useState('');
  const errorSummary = useRef<HTMLDivElement>(null);
  const money = (cents: number) => formatCents(cents, lang, currency);

  useEffect(() => {
    setReady(true);
  }, []);

  const { lines, fulfilment } = cart.value;
  const plan = useMemo(
    () => slotPlan(props.hours, new Date(), { fulfilment }),
    [props.hours, fulfilment, ready],
  );
  // Keep the chosen time valid when pickup/delivery changes the lead time.
  useEffect(() => {
    if (!ready) return;
    const valid =
      form.when === 'asap'
        ? plan.asap
        : plan.slots.some((s) => `${s.date} ${s.time}` === form.when);
    if (!valid) setForm((f) => ({ ...f, when: plan.asap ? 'asap' : '' }));
  }, [plan, ready]);

  const delivery = checkPostal(form.postal, props.zone, props.origin, props.lookup);
  const totals = computeTotals({ lines, fulfilment, ...pricing, tip: form.tip });
  const errors = submitted ? validateCheckout(form, { fulfilment, delivery }) : {};
  const errorCount = Object.keys(errors).length;

  if (!ready) {
    return <div aria-hidden="true" class={`min-h-44 ${cardClass}`} />;
  }
  if (lines.length === 0) {
    return (
      <div class={`min-h-44 text-center ${cardClass} p-8`} data-testid="checkout-empty">
        <p class="text-lg">{m.empty}</p>
        <a
          href={links.menu}
          class="mt-4 inline-flex min-h-12 items-center rounded-full bg-primary px-6 font-semibold text-white"
        >
          {m.browse}
        </a>
      </div>
    );
  }

  const set = <K extends keyof CheckoutForm>(key: K, value: CheckoutForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
  };
  const errorText = (
    field: CheckoutField,
    error: CheckoutError | undefined,
  ): string | undefined => {
    if (!error) return undefined;
    if (error === 'outOfZone') return m.fieldErrors.outOfZone;
    if (field === 'when') return m.fieldErrors.when;
    if (error === 'invalid' && (field === 'phone' || field === 'email' || field === 'postal'))
      return m.fieldErrors[field];
    return m.fieldErrors.required;
  };
  const field = (name: CheckoutField) => {
    const text = errorText(name, errors[name]);
    return {
      id: `co-${name}`,
      'aria-invalid': text ? true : undefined,
      'aria-describedby': text ? `co-${name}-error` : undefined,
      error: text ? (
        <p id={`co-${name}-error`} class="mt-1 text-sm font-semibold text-primary">
          {text}
        </p>
      ) : null,
    };
  };

  const dayLabel = (s: Slot): string =>
    s.inDays === 0 ? m.today : s.inDays === 1 ? m.tomorrow : (m.days[s.weekday] ?? s.weekday);
  const slotDays = [...new Set(plan.slots.map((s) => s.date))];

  const submit = async (e: Event) => {
    e.preventDefault();
    setSubmitted(true);
    setFailed(false);
    const found = validateCheckout(form, { fulfilment, delivery });
    const first = FIELD_ORDER.find((f) => found[f]);
    if (first) {
      errorSummary.current?.focus();
      return;
    }
    setPlacing(true);
    try {
      const input = buildOrder({
        slug: props.slug,
        lang,
        currency,
        now: new Date(),
        cart: cart.value,
        form,
        totals,
        offer:
          pricing.offerId && pricing.percentOff
            ? { id: pricing.offerId, percentOff: pricing.percentOff }
            : undefined,
      });
      const result = await submitter.submit(input);
      try {
        sessionStorage.setItem(
          confirmationKey(props.slug),
          JSON.stringify(toConfirmation(OrderPayload.parse(input), result)),
        );
      } catch {
        // storage blocked: the confirmation page falls back to a generic thank-you
      }
      try {
        // Menu lines only, for "Order again" (T033, ADR-016).
        localStorage.setItem(
          lastOrderKey(props.slug),
          serializeLastOrder(cart.value.lines, new Date()),
        );
      } catch {
        // storage blocked: no reorder shortcut next time
      }
      clearCart();
      location.assign(links.confirmation);
    } catch {
      setFailed(true);
      setPlacing(false);
    }
  };

  const name = field('name');
  const phone = field('phone');
  const email = field('email');
  const street = field('street');
  const postal = field('postal');
  const when = field('when');
  const tipIsCustom = form.tip.kind === 'amount';

  return (
    <form
      noValidate
      onSubmit={(e) => {
        void submit(e);
      }}
      class="grid gap-6 md:grid-cols-[1fr_22rem] md:items-start"
    >
      <div class="min-w-0 space-y-6">
        <div
          ref={errorSummary}
          tabIndex={-1}
          role="alert"
          class={
            errorCount || failed
              ? 'rounded-2xl bg-primary/10 p-4 font-semibold text-primary ring-1 ring-primary'
              : 'sr-only'
          }
        >
          {failed
            ? fill(m.failed, { phone: props.phone })
            : errorCount
              ? fill(m.errors, { count: errorCount })
              : ''}
        </div>

        <fieldset class={cardClass}>
          <legend class="sr-only">{m.mode}</legend>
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
                {f === 'delivery' ? m.modeDelivery : m.modePickup}
              </label>
            ))}
          </div>
        </fieldset>

        {fulfilment === 'delivery' && (
          <FreeDeliveryBar
            lang={lang}
            currency={currency}
            totals={totals}
            thresholdCents={pricing.freeDeliveryOverCents}
            messages={{ left: m.freeDeliveryLeft, done: m.freeDeliveryDone }}
          />
        )}
        {fulfilment === 'delivery' && (
          <fieldset class={`${cardClass} space-y-4`}>
            <legend class="float-left mb-2 w-full font-display text-xl font-bold">
              {m.address}
            </legend>
            <div class="clear-both">
              <label for={street.id} class="font-semibold">
                {m.street}
              </label>
              <input
                id={street.id}
                autocomplete="street-address"
                value={form.street}
                onInput={(e) => {
                  set('street', e.currentTarget.value);
                }}
                aria-invalid={street['aria-invalid']}
                aria-describedby={street['aria-describedby']}
                class={inputClass}
              />
              {street.error}
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="co-unit" class="font-semibold">
                  {m.unit}
                </label>
                <input
                  id="co-unit"
                  value={form.unit}
                  onInput={(e) => {
                    set('unit', e.currentTarget.value);
                  }}
                  class={inputClass}
                />
              </div>
              <div>
                <label for={postal.id} class="font-semibold">
                  {m.postal}
                </label>
                <input
                  id={postal.id}
                  autocomplete="postal-code"
                  autocapitalize="characters"
                  maxLength={7}
                  value={form.postal}
                  onInput={(e) => {
                    set('postal', e.currentTarget.value.toUpperCase());
                  }}
                  aria-invalid={postal['aria-invalid']}
                  aria-describedby={[postal['aria-describedby'], 'co-zone']
                    .filter(Boolean)
                    .join(' ')}
                  class={inputClass}
                />
              </div>
            </div>
            {postal.error}
            <div id="co-zone" aria-live="polite" data-testid="zone-status">
              {delivery.status === 'in' && (
                <p class="font-semibold text-[var(--color-open)]">
                  ✓ {fill(m.zoneIn, { fsa: delivery.fsa })}
                </p>
              )}
              {delivery.status === 'unknown' && <p>{fill(m.zoneUnknown, { fsa: delivery.fsa })}</p>}
              {delivery.status === 'out' && (
                <div class="rounded-xl bg-accent/30 p-3">
                  <p>
                    {fill(m.zoneOut, {
                      fsa: delivery.fsa,
                      km: delivery.distanceKm.toLocaleString(lang),
                    })}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFulfilment('pickup');
                    }}
                    class="mt-2 inline-flex min-h-11 items-center rounded-full border-2 border-current px-4 font-semibold"
                  >
                    {m.switchPickup}
                  </button>
                </div>
              )}
            </div>
            <div>
              <label for="co-instructions" class="font-semibold">
                {m.instructions}
              </label>
              <input
                id="co-instructions"
                maxLength={200}
                value={form.instructions}
                onInput={(e) => {
                  set('instructions', e.currentTarget.value);
                }}
                class={inputClass}
              />
            </div>
          </fieldset>
        )}

        <section aria-labelledby="co-when-title" class={cardClass}>
          <h2 id="co-when-title" class="font-display text-xl font-bold">
            {m.when}
          </h2>
          {plan.slots.length === 0 && !plan.asap ? (
            <p class="mt-2" data-testid="no-slots">
              {fill(m.noSlots, { phone: props.phone })}
            </p>
          ) : (
            <>
              {!plan.asap && (
                <p class="mt-2 text-[var(--color-muted)]" data-testid="closed-now">
                  {m.closedNow}
                </p>
              )}
              <label for={when.id} class="mt-3 block font-semibold">
                {fill(m.whenLabel, {
                  mode: fulfilment === 'delivery' ? m.modeDelivery : m.modePickup,
                })}
              </label>
              <select
                id={when.id}
                value={form.when}
                onChange={(e) => {
                  set('when', e.currentTarget.value);
                }}
                aria-invalid={when['aria-invalid']}
                aria-describedby={when['aria-describedby']}
                class={inputClass}
              >
                {!plan.asap && <option value="">{m.chooseTime}</option>}
                {plan.asap && (
                  <option value="asap">
                    {fill(m.asap, { minutes: PREP_MINUTES[fulfilment] })}
                  </option>
                )}
                {slotDays.map((date) => {
                  const day = plan.slots.filter((s) => s.date === date);
                  const first = day[0];
                  return (
                    first && (
                      <optgroup key={date} label={dayLabel(first)}>
                        {day.map((s) => (
                          <option key={s.time} value={`${s.date} ${s.time}`}>
                            {dayLabel(s)} · {formatTime(s.time, lang)}
                          </option>
                        ))}
                      </optgroup>
                    )
                  );
                })}
              </select>
              {when.error}
            </>
          )}
        </section>

        <fieldset class={`${cardClass} space-y-4`}>
          <legend class="float-left mb-1 w-full font-display text-xl font-bold">{m.contact}</legend>
          <p class="clear-both text-sm text-[var(--color-muted)]">{m.contactHint}</p>
          <div>
            <label for={name.id} class="font-semibold">
              {m.name}
            </label>
            <input
              id={name.id}
              autocomplete="name"
              value={form.name}
              onInput={(e) => {
                set('name', e.currentTarget.value);
              }}
              aria-invalid={name['aria-invalid']}
              aria-describedby={name['aria-describedby']}
              class={inputClass}
            />
            {name.error}
          </div>
          <div>
            <label for={phone.id} class="font-semibold">
              {m.phone}
            </label>
            <input
              id={phone.id}
              type="tel"
              autocomplete="tel-national"
              inputMode="tel"
              value={form.phone}
              onInput={(e) => {
                set('phone', e.currentTarget.value);
              }}
              aria-invalid={phone['aria-invalid']}
              aria-describedby={phone['aria-describedby']}
              class={inputClass}
            />
            {phone.error}
          </div>
          <div>
            <label for={email.id} class="font-semibold">
              {m.email}
            </label>
            <input
              id={email.id}
              type="email"
              autocomplete="email"
              value={form.email}
              onInput={(e) => {
                set('email', e.currentTarget.value);
              }}
              aria-invalid={email['aria-invalid']}
              aria-describedby={email['aria-describedby']}
              class={inputClass}
            />
            {email.error}
          </div>
        </fieldset>

        <fieldset class={cardClass}>
          <legend class="float-left mb-3 w-full font-display text-xl font-bold">{m.tip}</legend>
          <div class="clear-both grid grid-cols-5 gap-2">
            {TIP_PERCENTS.map((p) => {
              const active = form.tip.kind === 'percent' && form.tip.percent === p;
              return (
                <label
                  key={p}
                  class={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary ${
                    active ? 'border-primary bg-primary text-white' : 'border-black/15'
                  }`}
                >
                  <input
                    type="radio"
                    name="tip"
                    checked={active}
                    onChange={() => {
                      set('tip', { kind: 'percent', percent: p });
                    }}
                    class="sr-only"
                  />
                  {p === 0 ? m.tipNone : `${String(p)} %`}
                </label>
              );
            })}
            <label
              class={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary ${
                tipIsCustom ? 'border-primary bg-primary text-white' : 'border-black/15'
              }`}
            >
              <input
                type="radio"
                name="tip"
                checked={tipIsCustom}
                onChange={() => {
                  set('tip', {
                    kind: 'amount',
                    cents: Math.round(Number(customTip.replace(',', '.')) * 100) || 0,
                  });
                }}
                class="sr-only"
              />
              {m.tipOther}
            </label>
          </div>
          {tipIsCustom && (
            <div class="mt-3">
              <label for="co-tip" class="font-semibold">
                {m.tipAmount}
              </label>
              <input
                id="co-tip"
                inputMode="decimal"
                value={customTip}
                onInput={(e) => {
                  const v = e.currentTarget.value;
                  setCustomTip(v);
                  const cents = Math.round(Number(v.replace(',', '.')) * 100);
                  set('tip', {
                    kind: 'amount',
                    cents: Number.isFinite(cents) && cents > 0 ? Math.min(cents, 100000) : 0,
                  });
                }}
                class={inputClass}
              />
            </div>
          )}
        </fieldset>

        <fieldset class={`${cardClass} space-y-2`}>
          <legend class="float-left mb-2 w-full font-display text-xl font-bold">{m.payment}</legend>
          {(['online', 'in-person'] as const).map((p) => (
            <label
              key={p}
              class="clear-both flex min-h-12 cursor-pointer items-start gap-3 rounded-xl p-2 hover:bg-black/5"
            >
              <input
                type="radio"
                name="payment"
                checked={form.payment === p}
                onChange={() => {
                  set('payment', p);
                }}
                class="mt-1 size-5 accent-[var(--color-primary)]"
              />
              <span>
                <span class="block font-semibold">
                  {p === 'online'
                    ? m.payOnline
                    : fulfilment === 'delivery'
                      ? m['payInPerson.delivery']
                      : m['payInPerson.pickup']}
                </span>
                {p === 'online' && (
                  <span class="block text-sm text-[var(--color-muted)]">{m.payOnlineHint}</span>
                )}
              </span>
            </label>
          ))}
        </fieldset>

        <label class="flex cursor-pointer items-start gap-3 px-1">
          <input
            type="checkbox"
            checked={form.marketing}
            onChange={(e) => {
              set('marketing', e.currentTarget.checked);
            }}
            class="mt-1 size-5 shrink-0 accent-[var(--color-primary)]"
          />
          <span class="text-sm">{fill(m.marketing, { restaurant: props.restaurant })}</span>
        </label>
      </div>

      <section aria-labelledby="co-summary" class={`${cardClass} md:sticky md:top-20`}>
        <div class="flex items-baseline justify-between gap-2">
          <h2 id="co-summary" class="font-display text-xl font-bold">
            {m.summary}
          </h2>
          <a
            href={links.cart}
            class="text-sm font-semibold text-primary underline underline-offset-4"
          >
            {m.edit}
          </a>
        </div>
        <ul class="mt-3 space-y-1 text-sm">
          {lines.map((l) => (
            <li key={l.key} class="flex justify-between gap-3">
              <span>
                {l.qty} × {l.name[lang]}
                {l.choices.length > 0 && (
                  <span class="block text-[var(--color-muted)]">
                    {l.choices.map((c) => c.name[lang]).join(', ')}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
        <div class="mt-4 border-t border-black/10 pt-4">
          <TotalsList
            lang={lang}
            currency={currency}
            totals={totals}
            fulfilment={fulfilment}
            pricing={pricing}
            messages={props.totalsMessages}
            showTip
            testId="checkout-totals"
          />
        </div>
        <button
          type="submit"
          disabled={placing}
          class="mt-5 flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-semibold text-white disabled:opacity-70"
        >
          {placing ? m.placing : fill(m.place, { total: money(totals.totalCents) })}
        </button>
        <p class="mt-3 text-xs text-[var(--color-muted)]">
          {m.terms.split(/(\{terms\}|\{privacy\})/).map((part) =>
            part === '{terms}' ? (
              <a href={links.terms} class="underline">
                {m.termsLink}
              </a>
            ) : part === '{privacy}' ? (
              <a href={links.privacy} class="underline">
                {m.privacyLink}
              </a>
            ) : (
              part
            ),
          )}
        </p>
        <p class="mt-2 rounded-xl bg-black/5 p-3 text-xs" data-testid="checkout-demo-note">
          {m.demoNote}
        </p>
      </section>
    </form>
  );
}
