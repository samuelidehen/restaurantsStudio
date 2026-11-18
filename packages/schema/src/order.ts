import { z } from 'zod';
import { Cents, DeltaCents, IsoDate, IsoDateTime, Localized, Slug, Time } from './common.ts';

/**
 * The order handed to an `OrderSubmitter` (FR-PROD-1). In spec 001 only `DemoSubmitter` receives it
 * and nothing leaves the browser; spec 002 sends it to the restaurant. Prices are integer cents.
 */
export const OrderChoice = z.strictObject({
  groupId: z.string().min(1),
  choiceId: z.string().min(1),
  name: Localized,
  priceDeltaCents: DeltaCents,
});

export const OrderLine = z.strictObject({
  itemId: z.string().min(1),
  name: Localized,
  qty: z.number().int().min(1).max(20),
  /** Item price before options; the line costs (baseCents + Σ choices) × qty. */
  baseCents: Cents,
  choices: z.array(OrderChoice),
  notes: z.string().max(140).optional(),
});

/** Canadian postal code, normalized to `A1A 1A1`. */
export const PostalCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(
    /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z] ?\d[ABCEGHJ-NPRSTV-Z]\d$/,
    'must be a Canadian postal code',
  )
  .transform((p) => `${p.slice(0, 3)} ${p.slice(-3)}`);

/** North American phone number, normalized to its 10 digits. */
export const PhoneNumber = z
  .string()
  .transform((p) => p.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''))
  .pipe(z.string().regex(/^[2-9]\d{2}[2-9]\d{6}$/, 'must be a 10-digit phone number'));

export const DeliveryAddress = z.strictObject({
  street: z.string().trim().min(3).max(120),
  unit: z.string().trim().max(20).optional(),
  city: z.string().trim().max(80).optional(),
  postal: PostalCode,
  instructions: z.string().trim().max(200).optional(),
});

export const Fulfilment = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('pickup') }),
  z.strictObject({ kind: z.literal('delivery'), address: DeliveryAddress }),
]);

export const OrderTime = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('asap') }),
  z.strictObject({ kind: z.literal('scheduled'), date: IsoDate, time: Time }),
]);

export const OrderTotals = z
  .strictObject({
    subtotalCents: Cents,
    discountCents: Cents,
    deliveryCents: Cents,
    taxes: z.array(
      z.strictObject({ id: z.string().min(1), percent: z.number().nonnegative(), cents: Cents }),
    ),
    tipCents: Cents,
    totalCents: Cents,
  })
  .refine(
    (t) =>
      t.totalCents ===
      t.subtotalCents -
        t.discountCents +
        t.deliveryCents +
        t.taxes.reduce((n, x) => n + x.cents, 0) +
        t.tipCents,
    {
      message: 'total must equal subtotal − discount + delivery + taxes + tip',
      path: ['totalCents'],
    },
  );

export const OrderPayload = z
  .strictObject({
    slug: Slug,
    lang: z.enum(['fr', 'en']),
    currency: z.enum(['CAD', 'USD']),
    createdAt: IsoDateTime,
    fulfilment: Fulfilment,
    when: OrderTime,
    customer: z.strictObject({
      name: z.string().trim().min(2).max(80),
      phone: PhoneNumber,
      email: z.email().optional(),
    }),
    lines: z.array(OrderLine).min(1),
    totals: OrderTotals,
    /** The restaurant offer behind `totals.discountCents` (T031). */
    offer: z
      .strictObject({ id: z.string().min(1), percentOff: z.number().positive().max(100) })
      .optional(),
    payment: z.enum(['online', 'in-person']),
    consent: z.strictObject({
      /** Law 25 / CASL: marketing is opt-in, never pre-checked. */
      marketing: z.boolean(),
      termsAccepted: z.literal(true),
    }),
  })
  .refine(
    (o) =>
      o.totals.subtotalCents ===
      o.lines.reduce(
        (n, l) => n + (l.baseCents + l.choices.reduce((c, x) => c + x.priceDeltaCents, 0)) * l.qty,
        0,
      ),
    { message: 'subtotal must match the lines', path: ['totals', 'subtotalCents'] },
  )
  .refine((o) => o.totals.discountCents === 0 || o.offer !== undefined, {
    message: 'a discount needs the offer it comes from',
    path: ['offer'],
  });

export type OrderLine = z.infer<typeof OrderLine>;
export type OrderPayload = z.infer<typeof OrderPayload>;
export type OrderPayloadInput = z.input<typeof OrderPayload>;
