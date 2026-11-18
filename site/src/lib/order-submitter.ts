import { OrderPayload, type OrderPayloadInput } from '@rdsf/schema';

export interface OrderResult {
  orderNumber: string;
  receivedAt: string;
}

/**
 * The checkout's only way out (FR-PROD-1). Spec 001 ships `DemoSubmitter`; spec 002 adds an
 * implementation that sends the order to the restaurant and takes payment.
 */
export interface OrderSubmitter {
  submit(order: OrderPayloadInput): Promise<OrderResult>;
}

/**
 * Demo mode (constitution §2.1): validates the order like a real backend would, then pretends to
 * accept it. No network request is made and nothing is stored.
 */
export class DemoSubmitter implements OrderSubmitter {
  constructor(
    private readonly delayMs = 600,
    private readonly random: () => number = Math.random,
  ) {}

  async submit(order: OrderPayloadInput): Promise<OrderResult> {
    const parsed = OrderPayload.parse(order);
    await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    return {
      orderNumber: `D-${String(1000 + Math.floor(this.random() * 9000))}`,
      receivedAt: parsed.createdAt,
    };
  }
}
