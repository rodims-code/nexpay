import type { TransferStatus } from './types.ts'

export const isSandbox = (process.env.PAYMENTS_ENV ?? 'sandbox') === 'sandbox'
export const countryConfig = {
  CD: { name: 'RDC', currency: 'CDF', dialCode: '+243' },
  CG: { name: 'Congo', currency: 'XAF', dialCode: '+242' },
  GA: { name: 'Gabon', currency: 'XAF', dialCode: '+241' },
  CM: { name: 'Cameroun', currency: 'XAF', dialCode: '+237' },
  SN: { name: 'Sénégal', currency: 'XOF', dialCode: '+221' },
  CI: { name: 'Côte d’Ivoire', currency: 'XOF', dialCode: '+225' },
} as const
export type CountryCode = keyof typeof countryConfig
const enabledCountries = new Set(
  (process.env.ENABLED_COUNTRIES ?? 'CD,CG,GA,CM,SN,CI')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
)
const excludedNetworks = new Set(
  (process.env.EXCLUDED_NETWORKS ?? 'paydunya_sn')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
)
const sandboxDefaultRoutes: ConfiguredRoute[] = [
  // Route et réseau documentés dans l'exemple officiel du sandbox SasPay.
  {
    country: 'BJ',
    countryName: 'Bénin',
    network: 'mtn_bj',
    networkName: 'MTN Mobile Money',
    currency: 'XOF',
    payin: true,
    payout: false,
    testOnly: true,
  },
]
export function filterConfiguredRoutes(
  routes: ConfiguredRoute[],
  enabled: Iterable<string>,
  excluded: Iterable<string>,
) {
  const allowedCountries = new Set(enabled)
  const blockedNetworks = new Set(excluded)
  return routes.filter(
    (route) =>
      allowedCountries.has(route.country) &&
      !blockedNetworks.has(route.network),
  )
}
export function isCurrencyPairEnabled(
  from: string,
  to: string,
  crossBorderConfirmed: boolean,
) {
  return from === to || crossBorderConfirmed
}
const configuredRoutes = filterConfiguredRoutes(
  parseRoutes(process.env.SASPAY_ROUTES),
  enabledCountries,
  excludedNetworks,
)
export const paymentConfig = {
  provider: process.env.PAYMENTS_PROVIDER ?? 'saspay',
  environment: process.env.PAYMENTS_ENV ?? 'sandbox',
  baseUrl: isSandbox
    ? 'https://sandbox-api.saspay.me/api/v1'
    : (process.env.SASPAY_BASE_URL ?? 'https://api.saspay.me/api/v1'),
  minimumAmount: process.env.PAYMENTS_MINIMUM_AMOUNT ?? '0.00',
  maximumAmount: process.env.PAYMENTS_MAXIMUM_AMOUNT ?? '',
  routes:
    configuredRoutes.length > 0
      ? configuredRoutes
      : isSandbox
        ? sandboxDefaultRoutes
        : [],
  enabledCountries: [...enabledCountries],
  excludedNetworks: [...excludedNetworks],
} as const

export interface ConfiguredRoute {
  country: string
  network: string
  currency: string
  countryName?: string
  networkName?: string
  payin?: boolean
  payout?: boolean
  testOnly?: boolean
  minimumAmount?: string
  maximumAmount?: string
}
function parseRoutes(value?: string): ConfiguredRoute[] {
  if (!value) return []
  try {
    return JSON.parse(value) as ConfiguredRoute[]
  } catch {
    return []
  }
}

export function decimal(value: string): string {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) throw new Error('Montant invalide')
  return value.includes('.')
    ? value.padEnd(value.indexOf('.') + 3, '0')
    : `${value}.00`
}
export function addDecimal(a: string, b: string): string {
  const [ai, af = ''] = a.split('.')
  const [bi, bf = ''] = b.split('.')
  const cents =
    Number(`${ai}${af.padEnd(2, '0')}`) + Number(`${bi}${bf.padEnd(2, '0')}`)
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`
}
export function calculateFee(
  amount: string,
  tier: {
    percent: string
    fixed: string
    floor_amount?: string | null
    cap_amount?: string | null
  },
): string {
  const base =
    (Number(amount) * Number(tier.percent)) / 100 + Number(tier.fixed)
  const floor = tier.floor_amount ? Number(tier.floor_amount) : 0
  const cap = tier.cap_amount
    ? Number(tier.cap_amount)
    : Number.POSITIVE_INFINITY
  return Math.min(Math.max(base, floor), cap).toFixed(2)
}
export function canTransition(
  from: TransferStatus,
  to: TransferStatus,
): boolean {
  const transitions: Record<TransferStatus, TransferStatus[]> = {
    created: ['payment_pending'],
    payment_pending: ['paid', 'payment_failed'],
    paid: ['payout_pending'],
    payout_pending: ['paid_out', 'payout_failed'],
    payout_failed: ['manual_settlement'],
    paid_out: [],
    payment_failed: [],
    manual_settlement: [],
  }
  return transitions[from].includes(to)
}
