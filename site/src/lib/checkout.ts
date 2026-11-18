import { PhoneNumber, PostalCode, type OrderPayloadInput } from '@rdsf/schema';
import { z } from 'zod';
import type { CartState, Tip, Totals } from './cart.ts';
import type { DeliveryCheck } from './delivery-check.ts';

/** Everything the diner types. Kept in memory only (ADR-016). */
export interface CheckoutForm {
  name: string;
  phone: string;
  email: string;
  street: string;
  unit: string;
  postal: string;
  instructions: string;
  /** `asap` or `YYYY-MM-DD HH:MM`. */
  when: string;
  tip: Tip;
  payment: 'online' | 'in-person';
  marketing: boolean;
}

export const EMPTY_FORM: CheckoutForm = {
  name: '',
  phone: '',
  email: '',
  street: '',
  unit: '',
  postal: '',
  instructions: '',
  when: '',
  tip: { kind: 'percent', percent: 15 },
  payment: 'online',
  marketing: false,
};

export type CheckoutField = 'name' | 'phone' | 'email' | 'street' | 'postal' | 'when';
export type CheckoutError = 'required' | 'invalid' | 'outOfZone';

/** Field order = the order errors are announced and the first one focused. */
export const FIELD_ORDER: CheckoutField[] = ['street', 'postal', 'when', 'name', 'phone', 'email'];

export function validateCheckout(
  form: CheckoutForm,
  ctx: { fulfilment: CartState['fulfilment']; delivery: DeliveryCheck },
): Partial<Record<CheckoutField, CheckoutError>> {
  const errors: Partial<Record<CheckoutField, CheckoutError>> = {};
  if (ctx.fulfilment === 'delivery') {
    if (form.street.trim().length < 3) errors.street = 'required';
    if (!form.postal.trim()) errors.postal = 'required';
    else if (!PostalCode.safeParse(form.postal).success) errors.postal = 'invalid';
    else if (ctx.delivery.status === 'out') errors.postal = 'outOfZone';
  }
  if (!form.when) errors.when = 'required';
  if (form.name.trim().length < 2) errors.name = 'required';
  if (!form.phone.trim()) errors.phone = 'required';
  else if (!PhoneNumber.safeParse(form.phone).success) errors.phone = 'invalid';
  if (form.email.trim() && !z.email().safeParse(form.email.trim()).success)
    errors.email = 'invalid';
  return errors;
}

const optional = (s: string): string | undefined => s.trim() || undefined;
const defined = <T extends object>(o: T): T =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

/** The payload for the `OrderSubmitter`; the caller has validated the form first. */
export function buildOrder(args: {
  slug: string;
  lang: 'fr' | 'en';
  currency: 'CAD' | 'USD';
  now: Date;
  cart: CartState;
  form: CheckoutForm;
  totals: Totals;
  /** The offer behind the discount, if any (T031). */
  offer?: { id: string; percentOff: number } | undefined;
}): OrderPayloadInput {
  const { form, cart, totals } = args;
  const [date = '', time = ''] = form.when.split(' ');
  return {
    slug: args.slug,
    lang: args.lang,
    currency: args.currency,
    createdAt: args.now.toISOString(),
    fulfilment:
      cart.fulfilment === 'delivery'
        ? {
            kind: 'delivery',
            address: defined({
              street: form.street.trim(),
              unit: optional(form.unit),
              postal: form.postal,
              instructions: optional(form.instructions),
            }),
          }
        : { kind: 'pickup' },
    when: form.when === 'asap' ? { kind: 'asap' } : { kind: 'scheduled', date, time },
    customer: defined({ name: form.name.trim(), phone: form.phone, email: optional(form.email) }),
    lines: cart.lines.map((l) =>
      defined({
        itemId: l.itemId,
        name: l.name,
        qty: l.qty,
        baseCents: l.baseCents,
        choices: l.choices,
        notes: l.notes,
      }),
    ),
    totals: {
      subtotalCents: totals.subtotalCents,
      discountCents: totals.discountCents,
      deliveryCents: totals.deliveryCents,
      taxes: totals.taxes.map(({ id, percent, cents }) => ({ id, percent, cents })),
      tipCents: totals.tipCents,
      totalCents: totals.totalCents,
    },
    ...(args.offer && totals.discountCents > 0 ? { offer: args.offer } : {}),
    payment: form.payment,
    consent: { marketing: form.marketing, termsAccepted: true },
  };
}
