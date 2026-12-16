import '@tanstack/react-start/server-only'
import crypto from 'node:crypto'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { and, eq, gte, or } from 'drizzle-orm'
import { db } from '#/db'
import { paymentTransaction, transaction } from '#/db/schema'
import { auth } from '#/lib/auth'
import { canTransition, decimal, paymentConfig } from './config.ts'
import { getProvider } from './registry.ts'
import type { TransferStatus } from './types.ts'

export async function requireAuthenticatedUser() {
  const session = await auth.api.getSession({ headers: getRequestHeaders() })
  if (!session?.user) throw new Error('Utilisateur non authentifié')
  return session.user
}
function transition(id: string, from: TransferStatus, to: TransferStatus) {
  if (!canTransition(from, to))
    throw new Error('Transition de paiement invalide')
  return db
    .update(transaction)
    .set({ status: to, updatedAt: new Date() })
    .where(and(eq(transaction.id, id), eq(transaction.status, from)))
}
export async function synchronizePayment(
  payment: typeof paymentTransaction.$inferSelect,
) {
  if (!payment.providerReference) return payment
  const [currentTransfer] = await db
    .select()
    .from(transaction)
    .where(eq(transaction.id, payment.transactionId))
    .limit(1)
  if (currentTransfer?.status === 'payout_pending' && payment.payoutReference) {
    const payoutStatus = await getProvider().verifyPayout(
      payment.payoutReference,
    )
    if (payoutStatus.status === 'success')
      await transition(payment.transactionId, 'payout_pending', 'paid_out')
    if (
      payoutStatus.status === 'failed' ||
      payoutStatus.status === 'cancelled'
    ) {
      await transition(payment.transactionId, 'payout_pending', 'payout_failed')
      await transition(
        payment.transactionId,
        'payout_failed',
        'manual_settlement',
      )
    }
    return payment
  }
  const verified = await getProvider().verifyPayment(payment.providerReference)
  const ok =
    verified.status === 'success' &&
    (!verified.amount || verified.amount === payment.amount) &&
    verified.currency.toUpperCase() === payment.currency.toUpperCase()
  const next =
    verified.status === 'success' && ok
      ? 'success'
      : verified.status === 'failed' || verified.status === 'cancelled'
        ? 'failed'
        : 'pending'
  const [updated] = await db
    .update(paymentTransaction)
    .set({ status: next, updatedAt: new Date() })
    .where(eq(paymentTransaction.id, payment.id))
    .returning()
  const [transfer] = await db
    .select()
    .from(transaction)
    .where(eq(transaction.id, payment.transactionId))
    .limit(1)
  if (next === 'success' && transfer?.status === 'payment_pending') {
    await transition(payment.transactionId, 'payment_pending', 'paid')
    const route = paymentConfig.routes.find(
      (item) =>
        item.network ===
          (transfer.recipientNetwork ?? transfer.paymentMethodBadge) &&
        item.currency === transfer.currency,
    )
    if (!route) return updated
    await transition(payment.transactionId, 'paid', 'payout_pending')
    const payoutKey = payment.payoutIdempotencyKey ?? crypto.randomUUID()
    if (route.payout === false) {
      await transition(payment.transactionId, 'payout_pending', 'payout_failed')
      await transition(
        payment.transactionId,
        'payout_failed',
        'manual_settlement',
      )
      return updated
    }
    try {
      const payout = await getProvider().initiatePayout({
        amount: transfer.amount,
        currency: transfer.currency,
        country: route.country,
        method: route.network,
        customerPhone: transfer.recipientPhone,
        recipientMsisdn: transfer.recipientPhone,
        description: `Versement NexPay ${transfer.reference}`,
        idempotencyKey: payoutKey,
      })
      await db
        .update(paymentTransaction)
        .set({
          payoutReference: payout.providerReference,
          payoutIdempotencyKey: payoutKey,
          updatedAt: new Date(),
        })
        .where(eq(paymentTransaction.id, payment.id))
      const payoutStatus = await getProvider().verifyPayout(
        payout.providerReference,
      )
      if (payoutStatus.status === 'success')
        await transition(payment.transactionId, 'payout_pending', 'paid_out')
      if (
        payoutStatus.status === 'failed' ||
        payoutStatus.status === 'cancelled'
      ) {
        await transition(
          payment.transactionId,
          'payout_pending',
          'payout_failed',
        )
        await transition(
          payment.transactionId,
          'payout_failed',
          'manual_settlement',
        )
      }
    } catch {
      await transition(payment.transactionId, 'payout_pending', 'payout_failed')
      await transition(
        payment.transactionId,
        'payout_failed',
        'manual_settlement',
      )
    }
  }
  if (next === 'failed' && transfer?.status === 'payment_pending')
    await transition(payment.transactionId, 'payment_pending', 'payment_failed')
  return updated
}
export async function getPaymentStatusServer(paymentId: string) {
  const rows = await db
    .select({ payment: paymentTransaction, userId: transaction.userId })
    .from(paymentTransaction)
    .innerJoin(
      transaction,
      eq(paymentTransaction.transactionId, transaction.id),
    )
    .where(
      or(
        eq(paymentTransaction.id, paymentId),
        eq(paymentTransaction.providerReference, paymentId),
      ),
    )
    .limit(1)
  if (!rows[0]) throw new Error('Paiement introuvable')
  const user = await auth.api.getSession({ headers: getRequestHeaders() })
  if (user?.user && user.user.id !== rows[0].userId)
    throw new Error('Non autorisé')
  const payment = await synchronizePayment(rows[0].payment)
  const [transfer] = await db
    .select({ status: transaction.status })
    .from(transaction)
    .where(eq(transaction.id, payment.transactionId))
    .limit(1)
  return {
    status: payment.status,
    transferStatus: transfer?.status ?? 'created',
  }
}
export async function getPaymentRatesServer() {
  return getProvider().getRates()
}
export async function reconcilePendingTransactionsServer() {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000)
  const rows = await db
    .select({ payment: paymentTransaction })
    .from(paymentTransaction)
    .where(gte(paymentTransaction.updatedAt, since))
    .limit(100)
  for (const row of rows) {
    if (row.payment.status === 'pending' || row.payment.status === 'success') {
      try {
        await synchronizePayment(row.payment)
      } catch {
        /* La prochaine réconciliation reprendra sans exposer l’erreur. */
      }
    }
  }
}
export async function initiatePaymentServer(data: {
  amount: string
  recipientName: string
  recipientPhone: string
  senderPhone: string
  senderNetwork: string
  country: string
  recipientNetwork: string
  originUrl: string
  idempotencyKey?: string
}) {
  const user = await requireAuthenticatedUser()
  if (data.idempotencyKey) {
    const [existing] = await db
      .select({ payment: paymentTransaction })
      .from(paymentTransaction)
      .innerJoin(
        transaction,
        eq(paymentTransaction.transactionId, transaction.id),
      )
      .where(
        and(
          eq(paymentTransaction.idempotencyKey, data.idempotencyKey),
          eq(transaction.userId, user.id),
        ),
      )
      .limit(1)
    if (existing) return { checkoutUrl: '', paymentId: existing.payment.id }
  }
  const amount = decimal(data.amount)
  const route = paymentConfig.routes.find(
    (r) =>
      r.country === data.country &&
      r.network === data.senderNetwork &&
      r.payin !== false,
  )
  if (
    !route ||
    route.currency !==
      (paymentConfig.routes.find((r) => r.network === data.recipientNetwork)
        ?.currency ?? route.currency)
  )
    throw new Error('Trajet non disponible')
  if (
    (paymentConfig.minimumAmount &&
      Number(amount) < Number(paymentConfig.minimumAmount)) ||
    (paymentConfig.maximumAmount &&
      Number(amount) > Number(paymentConfig.maximumAmount))
  )
    throw new Error('Montant hors limites')
  const idempotencyKey = crypto.randomUUID()
  const total = amount
  const [transfer] = await db
    .insert(transaction)
    .values({
      id: crypto.randomUUID(),
      reference: `NP-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      recipientName: data.recipientName.trim() || 'Destinataire',
      recipientPhone: data.recipientPhone.trim(),
      amount,
      fee: '0.00',
      total,
      currency: route.currency,
      paymentMethodName: 'SasPay',
      paymentMethodBadge: data.senderNetwork,
      recipientNetwork: data.recipientNetwork,
      status: 'created',
    })
    .returning()
  const [payment] = await db
    .insert(paymentTransaction)
    .values({
      id: crypto.randomUUID(),
      transactionId: transfer.id,
      provider: 'saspay',
      amount: total,
      currency: route.currency,
      status: 'pending',
      idempotencyKey: data.idempotencyKey ?? idempotencyKey,
    })
    .returning()
  await transition(transfer.id, 'created', 'payment_pending')
  try {
    const result = await getProvider().initiatePayment({
      amount: total,
      currency: route.currency,
      country: route.country,
      network: route.network,
      description: `Transfert NexPay ${transfer.reference}`,
      customer: {
        email: user.email,
        firstName: (user as any).firstName ?? user.name.split(' ')[0],
        lastName: (user as any).lastName ?? '-',
        phone: data.senderPhone,
      },
      metadata: { payment_id: payment.id, transaction_id: transfer.id },
      idempotencyKey: payment.idempotencyKey,
    })
    await db
      .update(paymentTransaction)
      .set({
        providerReference: result.providerReference,
        updatedAt: new Date(),
      })
      .where(eq(paymentTransaction.id, payment.id))
    return { checkoutUrl: result.checkoutUrl, paymentId: payment.id }
  } catch (error) {
    await db
      .update(paymentTransaction)
      .set({ status: 'failed', updatedAt: new Date() })
      .where(eq(paymentTransaction.id, payment.id))
    await transition(transfer.id, 'payment_pending', 'payment_failed')
    throw new Error('Impossible d’initier le paiement')
  }
}
