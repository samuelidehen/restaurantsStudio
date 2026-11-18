import { describe, expect, it } from 'vitest';
import { OrderPayload, PhoneNumber, PostalCode, type OrderPayloadInput } from './order.ts';

const valid = (): OrderPayloadInput => ({
  slug: 'ozias-pizza',
  lang: 'fr',
  currency: 'CAD',
  createdAt: '2026-11-18T15:00:00-05:00',
  fulfilment: { kind: 'delivery', address: { street: '315 Chemin Ozias-Leduc', postal: 'j3h4a7' } },
  when: { kind: 'asap' },
  customer: { name: 'Marie Tremblay', phone: '+1 (450) 446-0909' },
  lines: [
    {
      itemId: '127273',
      name: { fr: 'Pizza Nature', en: 'Nature Pizza' },
      qty: 2,
      baseCents: 1549,
      choices: [
        {
          groupId: 'size',
          choiceId: 'large',
          name: { fr: 'Grande', en: 'Large' },
          priceDeltaCents: 600,
        },
      ],
    },
  ],
  totals: {
    subtotalCents: 4298,
    discountCents: 430,
    deliveryCents: 0,
    taxes: [
      { id: 'gst', percent: 5, cents: 193 },
      { id: 'qst', percent: 9.975, cents: 386 },
    ],
    tipCents: 580,
    totalCents: 4298 - 430 + 193 + 386 + 580,
  },
  offer: { id: 'offer-1', percentOff: 10 },
  payment: 'online',
  consent: { marketing: false, termsAccepted: true },
});

describe('OrderPayload (FR-PROD-1)', () => {
  it('accepts a complete order and normalizes postal code and phone', () => {
    const order = OrderPayload.parse(valid());
    expect(order.fulfilment).toMatchObject({ address: { postal: 'J3H 4A7' } });
    expect(order.customer.phone).toBe('4504460909');
  });

  it('rejects totals that do not add up', () => {
    const o = valid();
    o.totals.totalCents += 1;
    expect(OrderPayload.safeParse(o).error?.issues[0]?.path).toEqual(['totals', 'totalCents']);
  });

  it('rejects a subtotal that does not match the lines', () => {
    const o = valid();
    o.totals.subtotalCents -= 100;
    o.totals.totalCents -= 100;
    expect(OrderPayload.safeParse(o).error?.issues.map((i) => i.path.join('.'))).toContain(
      'totals.subtotalCents',
    );
  });

  it('requires the offer behind a discount', () => {
    const noOffer = valid();
    delete noOffer.offer;
    expect(OrderPayload.safeParse(noOffer).error?.issues[0]?.path).toEqual(['offer']);
  });

  it('requires accepted terms, at least one line and a real contact', () => {
    expect(
      OrderPayload.safeParse({ ...valid(), consent: { marketing: false, termsAccepted: false } })
        .success,
    ).toBe(false);
    expect(OrderPayload.safeParse({ ...valid(), lines: [] }).success).toBe(false);
    expect(
      OrderPayload.safeParse({ ...valid(), customer: { name: 'M', phone: '123' } }).success,
    ).toBe(false);
  });
});

describe('PostalCode / PhoneNumber', () => {
  it.each([
    ['h1r 1x3', 'H1R 1X3'],
    [' J3H4A7 ', 'J3H 4A7'],
  ])('%s → %s', (input, out) => {
    expect(PostalCode.parse(input)).toBe(out);
  });

  it('rejects impossible postal codes and phones', () => {
    for (const p of ['12345', 'D1A 1A1', 'H1R 1X', 'Z1A1A1'])
      expect(PostalCode.safeParse(p).success).toBe(false);
    for (const p of ['450-446-090', '045 446 0909', ''])
      expect(PhoneNumber.safeParse(p).success).toBe(false);
    expect(PhoneNumber.parse('1-450-446-0909')).toBe('4504460909');
  });
});
