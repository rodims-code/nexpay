export type PaymentStatus = 'pending' | 'success' | 'failed' | 'cancelled'
export type TransferStatus =
  | 'created'
  | 'payment_pending'
  | 'paid'
  | 'payout_pending'
  | 'paid_out'
  | 'payment_failed'
  | 'payout_failed'
  | 'manual_settlement'

export interface PaymentInput {
  amount: string
  currency: string
  country: string
  network: string
  description: string
  customer: { email: string; firstName: string; lastName: string; phone: string }
  metadata: Record<string, string>
  idempotencyKey: string
  returnUrl?: string
}

export interface VerifiedPayment {
  status: PaymentStatus
  amount?: string
  currency: string
}

export interface PayoutInput {
  amount: string
  currency: string
  country: string
  method: string
  customerPhone: string
  recipientMsisdn: string
  description: string
  idempotencyKey: string
}

export interface PaymentProvider {
  name: string
  initiatePayment(input: PaymentInput): Promise<{ providerReference: string; checkoutUrl: string }>
  verifyPayment(providerReference: string): Promise<VerifiedPayment>
  initiatePayout(input: PayoutInput): Promise<{ providerReference: string }>
  verifyPayout(providerReference: string): Promise<{ status: PaymentStatus }>
  getRates(): Promise<unknown[]>
  parseWebhook(rawBody: string, headers: Headers): Promise<{ providerReference: string; status: PaymentStatus; eventId: string }>
}
