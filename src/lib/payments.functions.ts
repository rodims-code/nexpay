import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { getPaymentRatesServer, getPaymentStatusServer, initiatePaymentServer } from '#/server/payments/payments.server'
import { PAYMENT_TEST_NUMBERS, SANDBOX_CONFIG } from '#/server/payments/sandbox-data'

export const getSandboxData = createServerFn({ method: 'GET' }).handler(async () => process.env.PAYMENTS_ENV === 'sandbox' ? { config: SANDBOX_CONFIG, paymentNumbers: PAYMENT_TEST_NUMBERS } : null)
export const getPaymentReturnStatus = createServerFn({ method: 'POST' }).validator((data: { paymentId: string }) => data).handler(({ data }) => getPaymentStatusServer(data.paymentId))
export const getPaymentRates = createServerFn({ method: 'GET' }).handler(() => getPaymentRatesServer())
export const createPayment = createServerFn({ method: 'POST' }).validator((data: { amount: string; recipientName: string; recipientPhone: string; senderPhone: string; senderNetwork: string; country: string; recipientNetwork: string }) => data).handler(async ({ data }) => initiatePaymentServer({ ...data, originUrl: getRequest().url }))
