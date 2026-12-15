import type { TransferStatus } from './types.ts'

export const isSandbox = (process.env.PAYMENTS_ENV ?? 'sandbox') === 'sandbox'
const sandboxDefaultRoutes: ConfiguredRoute[] = [
  // Trajet et réseau documentés dans l'exemple officiel du sandbox SasPay.
  { country: 'BJ', countryName: 'Bénin', network: 'mtn_bj', networkName: 'MTN Mobile Money', currency: 'XOF' },
]
const configuredRoutes = parseRoutes(process.env.SASPAY_ROUTES)
export const paymentConfig = {
  provider: process.env.PAYMENTS_PROVIDER ?? 'saspay',
  environment: process.env.PAYMENTS_ENV ?? 'sandbox',
  baseUrl: process.env.SASPAY_BASE_URL ?? 'https://sandbox-api.saspay.me/api/v1',
  minimumAmount: process.env.PAYMENTS_MINIMUM_AMOUNT ?? '0.00',
  maximumAmount: process.env.PAYMENTS_MAXIMUM_AMOUNT ?? '1000000.00',
  routes: configuredRoutes.length > 0 ? configuredRoutes : isSandbox ? sandboxDefaultRoutes : [],
} as const

export interface ConfiguredRoute { country: string; network: string; currency: string; countryName?: string; networkName?: string }
function parseRoutes(value?: string): ConfiguredRoute[] {
  if (!value) return []
  try { return JSON.parse(value) as ConfiguredRoute[] } catch { return [] }
}

export function decimal(value: string): string {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) throw new Error('Montant invalide')
  return value.includes('.') ? value.padEnd(value.indexOf('.') + 3, '0') : `${value}.00`
}
export function addDecimal(a: string, b: string): string {
  const [ai, af = ''] = a.split('.'); const [bi, bf = ''] = b.split('.')
  const cents = Number(`${ai}${af.padEnd(2, '0')}`) + Number(`${bi}${bf.padEnd(2, '0')}`)
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`
}
export function calculateFee(amount: string, tier: { percent: string; fixed: string; floor_amount?: string | null; cap_amount?: string | null }): string {
  const base = Number(amount) * Number(tier.percent) / 100 + Number(tier.fixed)
  const floor = tier.floor_amount ? Number(tier.floor_amount) : 0
  const cap = tier.cap_amount ? Number(tier.cap_amount) : Number.POSITIVE_INFINITY
  return (Math.min(Math.max(base, floor), cap)).toFixed(2)
}
export function canTransition(from: TransferStatus, to: TransferStatus): boolean {
  return {
    created: ['payment_pending'], payment_pending: ['paid', 'payment_failed'], paid: ['payout_pending'],
    payout_pending: ['paid_out', 'payout_failed'], payout_failed: ['manual_settlement'],
    paid_out: [], payment_failed: [], manual_settlement: [],
  }[from].includes(to)
}
