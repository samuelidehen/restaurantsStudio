import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrderPayload, type OrderPayloadInput } from '@rdsf/schema';
import { toConfirmation } from './confirmation.ts';
import { DemoSubmitter } from './order-submitter.ts';

const order: OrderPayloadInput = {
  slug: 'ozias-pizza',
  lang: 'fr',
  currency: 'CAD',
  createdAt: '2026-11-18T15:00:00-05:00',
  fulfilment: {
    kind: 'delivery',
    address: { street: '315 Chemin Ozias-Leduc', postal: 'J3H 4A7', instructions: 'Porte arrière' },
  },
  when: { kind: 'asap' },
  customer: { name: 'Marie Tremblay', phone: '4504460909', email: 'marie@example.com' },
  lines: [
    { itemId: '1', name: { fr: 'Pizza', en: 'Pizza' }, qty: 1, baseCents: 1000, choices: [] },
  ],
  totals: {
    subtotalCents: 1000,
    discountCents: 0,
    deliveryCents: 0,
    taxes: [],
    tipCents: 0,
    totalCents: 1000,
  },
  payment: 'online',
  consent: { marketing: false, termsAccepted: true },
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('DemoSubmitter (FR-PROD-1, constitution §2.1)', () => {
  it('accepts a valid order without touching the network', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const result = await new DemoSubmitter(0, () => 0.5).submit(order);
    expect(result).toEqual({ orderNumber: 'D-5500', receivedAt: order.createdAt });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rejects an invalid order', async () => {
    await expect(new DemoSubmitter(0).submit({ ...order, lines: [] })).rejects.toThrow();
  });
});

describe('toConfirmation (ADR-016)', () => {
  it('keeps no customer data', () => {
    const c = toConfirmation(OrderPayload.parse(order), {
      orderNumber: 'D-1234',
      receivedAt: order.createdAt,
    });
    const json = JSON.stringify(c);
    for (const pii of ['Marie', '4504460909', 'marie@example.com', 'Ozias-Leduc', 'J3H', 'Porte']) {
      expect(json).not.toContain(pii);
    }
    expect(c).toMatchObject({
      orderNumber: 'D-1234',
      fulfilment: 'delivery',
      when: { kind: 'asap' },
    });
  });
});
