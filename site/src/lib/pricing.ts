/** Pricing settings the cart and checkout islands need, computed at build time. */
export interface Pricing {
  percentOff?: number;
  deliveryFeeCents: number;
  freeDeliveryOverCents: number;
  region: string;
  /** Tax labels by id, e.g. { gst: 'TPS (5 %)', qst: 'TVQ (9,975 %)' }. */
  taxLabels: Record<string, string>;
}
