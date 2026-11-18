import type { OrderPayload } from '@rdsf/schema';
import type { OrderResult } from './order-submitter.ts';

/**
 * What the confirmation page shows, passed through sessionStorage. It deliberately has no customer
 * fields: name, phone, email and address stay in memory only (ADR-016).
 */
export interface Confirmation {
  orderNumber: string;
  receivedAt: string;
  fulfilment: OrderPayload['fulfilment']['kind'];
  when: OrderPayload['when'];
  lines: OrderPayload['lines'];
  totals: OrderPayload['totals'];
  payment: OrderPayload['payment'];
  offer?: OrderPayload['offer'];
}

export const confirmationKey = (slug: string): string => `rdsf-confirmation:${slug}`;

export const toConfirmation = (order: OrderPayload, result: OrderResult): Confirmation => ({
  orderNumber: result.orderNumber,
  receivedAt: result.receivedAt,
  fulfilment: order.fulfilment.kind,
  when: order.when,
  lines: order.lines,
  totals: order.totals,
  payment: order.payment,
  ...(order.offer ? { offer: order.offer } : {}),
});
