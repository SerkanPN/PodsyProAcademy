import type { PaymentProvider } from '@/lib/types';

export interface ParsedWebhookEvent {
  provider: PaymentProvider;
  eventId: string;
  paymentRequestId?: string;
  externalTxId?: string;
  status: 'approved' | 'rejected' | 'refunded' | 'ignored';
  raw: Record<string, unknown>;
}

export interface PaymentWebhookAdapter {
  provider: PaymentProvider;
  verifySignature(rawBody: string, headers: Headers): Promise<boolean>;
  parseEvent(rawBody: string, headers: Headers): Promise<ParsedWebhookEvent>;
}

/**
 * Future payment providers (2Checkout, Payoneer, Stripe, PayPal)
 * implement this interface and register in adapters below.
 * Once verified, /api/webhooks/[provider] calls the exact same
 * atomic PostgreSQL RPC `approve_payment_request()`.
 */
export const webhookAdapters: Partial<Record<PaymentProvider, PaymentWebhookAdapter>> = {};
