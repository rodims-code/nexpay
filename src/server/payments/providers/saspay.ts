import crypto from 'node:crypto'
import type { PaymentProvider, PaymentInput, PayoutInput, PaymentStatus } from '../types.ts'
import { paymentConfig } from '../config.ts'

const apiKey = () => { if (!process.env.SASPAY_API_KEY) throw new Error('Configuration de paiement indisponible'); return process.env.SASPAY_API_KEY }
async function request(path: string, init: RequestInit = {}) {
  const response = await fetch(`${paymentConfig.baseUrl.replace(/\/$/, '')}${path}`, { ...init, headers: { Authorization: `Bearer ${apiKey()}`, Accept: 'application/json', 'Content-Type': 'application/json', ...(init.headers ?? {}) } })
  const json = await response.json().catch(() => ({})) as any
  if (!response.ok) { const e = new Error(`SasPay ${response.status}`); (e as any).status = response.status; (e as any).code = json?.error?.code ?? json?.code; throw e }
  return json?.data ?? json
}
const status = (value: unknown): PaymentStatus => value === 'SUCCESS' ? 'success' : value === 'FAILED' ? 'failed' : value === 'CANCELLED' ? 'cancelled' : 'pending'

export const saspayProvider: PaymentProvider = {
  name: 'saspay',
  async initiatePayment(input: PaymentInput) {
    const data = await request('/payments/softpay/', { method: 'POST', headers: { 'Idempotency-Key': input.idempotencyKey }, body: JSON.stringify({ amount: input.amount, currency: input.currency, country: input.country, network: input.network, description: input.description, customer: { email: input.customer.email, first_name: input.customer.firstName, last_name: input.customer.lastName, phone: input.customer.phone }, metadata: input.metadata, fee_charge_mode: 'ADD_ON' }) })
    if (typeof data.id !== 'string') throw new Error('Réponse de paiement invalide')
    return { providerReference: data.id, checkoutUrl: typeof data.checkout_url === 'string' ? data.checkout_url : '' }
  },
  async verifyPayment(reference) { const data = await request(`/payments/${encodeURIComponent(reference)}/verify/`); return { status: status(data.status), amount: typeof data.amount === 'string' ? data.amount : undefined, currency: typeof data.currency === 'string' ? data.currency : data.currency?.code } },
  async initiatePayout(input: PayoutInput) { const data = await request('/payouts/initialize/', { method: 'POST', headers: { 'Idempotency-Key': input.idempotencyKey }, body: JSON.stringify({ amount: input.amount, currency: input.currency, country: input.country, customer: { phone: input.customerPhone }, method: input.method, recipient: { msisdn: input.recipientMsisdn }, description: input.description }) }); if (typeof data.id !== 'string') throw new Error('Réponse de versement invalide'); return { providerReference: data.id } },
  async verifyPayout(reference) { const data = await request(`/payouts/${encodeURIComponent(reference)}/verify/`); return { status: status(data.status) } },
  async getRates() { const data = await request('/pricing/my-rates/'); return Array.isArray(data) ? data : [] },
  async parseWebhook(rawBody, headers) {
    const secret = process.env.SASPAY_WEBHOOK_SECRET; const signature = headers.get('X-Webhook-Signature'); const timestamp = headers.get('X-Webhook-Timestamp')
    if (!secret || !signature || !timestamp || !/^\d+$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) throw new Error('Webhook invalide')
    const expected = crypto.createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex')
    if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) throw new Error('Webhook invalide')
    const payload = JSON.parse(rawBody) as any; const reference = payload.data?.id ?? payload.data?.payment_id ?? payload.data?.payout_id
    if (typeof reference !== 'string' || typeof payload.event !== 'string') throw new Error('Webhook invalide')
    return { providerReference: reference, status: status(payload.event.endsWith('.success') ? 'SUCCESS' : payload.event.endsWith('.failed') ? 'FAILED' : 'PENDING'), eventId: typeof payload.id === 'string' ? payload.id : `${timestamp}:${reference}:${payload.event}` }
  },
}
