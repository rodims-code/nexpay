import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import {
  getPaymentRatesServer,
  getPaymentStatusServer,
  initiatePaymentServer,
} from '#/server/payments/payments.server'
import {
  PAYMENT_TEST_NUMBERS,
  SANDBOX_CONFIG,
} from '#/server/payments/sandbox-data'
import { paymentConfig } from '#/server/payments/config'

export const getSandboxData = createServerFn({ method: 'GET' }).handler(
  async () =>
    process.env.PAYMENTS_ENV === 'sandbox'
      ? { config: SANDBOX_CONFIG, paymentNumbers: PAYMENT_TEST_NUMBERS }
      : null,
)
export const getPaymentReturnStatus = createServerFn({ method: 'POST' })
  .validator((data: { paymentId: string }) => data)
  .handler(({ data }) => getPaymentStatusServer(data.paymentId))
export const getPaymentRoutes = createServerFn({ method: 'GET' }).handler(
  async () => {
    try {
      const rates = (await getPaymentRatesServer()) as Array<{
        country_code?: string
        currency?: string
        network_code?: string
        network_name?: string
        country_name?: string
        payin?: {
          available?: boolean
          tiers?: Array<{ min_amount?: string; max_amount?: string }>
        }
        payout?: { available?: boolean }
      }>
      return paymentConfig.routes.map((route) => {
        const rate = rates.find(
          (item) =>
            item.country_code === route.country &&
            item.network_code === route.network,
        )
        const tier = rate?.payin?.tiers?.[0]
        return {
          ...route,
          payin: rate?.payin?.available ?? route.payin ?? true,
          payout: rate?.payout?.available ?? route.payout ?? false,
          currency: rate?.currency ?? route.currency,
          countryName: rate?.country_name ?? route.countryName,
          networkName: rate?.network_name ?? route.networkName,
          minimumAmount: tier?.min_amount,
          maximumAmount: tier?.max_amount,
        }
      })
    } catch {
      return paymentConfig.routes
    }
  },
)
export const createPayment = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      amount: string
      recipientName: string
      recipientPhone: string
      senderPhone: string
      senderNetwork: string
      country: string
      recipientNetwork: string
      idempotencyKey?: string
    }) => data,
  )
  .handler(async ({ data }) =>
    initiatePaymentServer({ ...data, originUrl: getRequest().url }),
  )
