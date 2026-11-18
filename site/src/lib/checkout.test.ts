import { describe, expect, it } from 'vitest';
import { OrderPayload } from '@rdsf/schema';
import { buildLine, computeTotals, type CartState } from './cart.ts';
import { buildOrder, EMPTY_FORM, validateCheckout, type CheckoutForm } from './checkout.ts';

const pizza = {
  id: '127273',
  name: { fr: 'Pizza Nature', en: 'Nature Pizza' },
  priceCents: 1549,
  options: [
    {
      id: 'size',
      name: { fr: 'Format', en: 'Size' },
      min: 1,
      max: 1,
      choices: [{ id: 'large', name: { fr: 'Grande', en: 'Large' }, priceDeltaCents: 600 }],
    },
  ],
};
const cart: CartState = {
  fulfilment: 'delivery',
  lines: [buildLine(pizza, { size: ['large'] }, 2, 'Bien cuite')],
};
const form: CheckoutForm = {
  ...EMPTY_FORM,
  name: 'Marie Tremblay',
  phone: '450 446-0909',
  street: '315 Chemin Ozias-Leduc',
  postal: 'j3h4a7',
  when: '2026-11-18 18:30',
};
const inZone = { status: 'in', fsa: 'J3H', distanceKm: 2 } as const;

describe('validateCheckout', () => {
  it('passes a complete delivery form', () => {
    expect(validateCheckout(form, { fulfilment: 'delivery', delivery: inZone })).toEqual({});
  });

  it('flags missing and malformed fields', () => {
    expect(
      validateCheckout(
        { ...EMPTY_FORM, phone: '123', email: 'nope' },
        { fulfilment: 'delivery', delivery: { status: 'invalid' } },
      ),
    ).toEqual({
      street: 'required',
      postal: 'required',
      when: 'required',
      name: 'required',
      phone: 'invalid',
      email: 'invalid',
    });
  });

  it('blocks delivery out of the zone, but not pickup', () => {
    const out = { status: 'out', fsa: 'H2X', distanceKm: 30 } as const;
    expect(validateCheckout(form, { fulfilment: 'delivery', delivery: out })).toEqual({
      postal: 'outOfZone',
    });
    expect(
      validateCheckout(
        { ...form, street: '', postal: '' },
        { fulfilment: 'pickup', delivery: out },
      ),
    ).toEqual({});
  });
});

describe('buildOrder', () => {
  const totals = computeTotals({
    lines: cart.lines,
    fulfilment: 'delivery',
    percentOff: 10,
    deliveryFeeCents: 399,
    freeDeliveryOverCents: 3500,
    tip: { kind: 'percent', percent: 15 },
    region: 'QC',
  });

  it('produces a schema-valid payload that matches the cart', () => {
    const order = OrderPayload.parse(
      buildOrder({
        slug: 'ozias-pizza',
        lang: 'fr',
        currency: 'CAD',
        now: new Date('2026-11-18T20:00:00Z'),
        cart,
        form,
        totals,
        offer: { id: 'offer-1', percentOff: 10 },
      }),
    );
    expect(order.when).toEqual({ kind: 'scheduled', date: '2026-11-18', time: '18:30' });
    expect(order.fulfilment).toEqual({
      kind: 'delivery',
      address: { street: '315 Chemin Ozias-Leduc', postal: 'J3H 4A7' },
    });
    expect(order.lines[0]).toMatchObject({ qty: 2, baseCents: 1549, notes: 'Bien cuite' });
    expect(order.totals.totalCents).toBe(totals.totalCents);
    expect(order.consent).toEqual({ marketing: false, termsAccepted: true });
    expect(order.offer).toEqual({ id: 'offer-1', percentOff: 10 });
  });

  it('pickup drops the address; ASAP has no time', () => {
    const order = OrderPayload.parse(
      buildOrder({
        slug: 'ozias-pizza',
        lang: 'en',
        currency: 'CAD',
        now: new Date(),
        cart: { ...cart, fulfilment: 'pickup' },
        form: { ...form, when: 'asap' },
        totals: computeTotals({
          lines: cart.lines,
          fulfilment: 'pickup',
          deliveryFeeCents: 399,
          freeDeliveryOverCents: 3500,
          region: 'QC',
        }),
      }),
    );
    expect(order.fulfilment).toEqual({ kind: 'pickup' });
    expect(order.when).toEqual({ kind: 'asap' });
  });
});
