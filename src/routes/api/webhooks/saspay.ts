import { createFileRoute } from '@tanstack/react-router'
import crypto from 'node:crypto'
import { eq } from 'drizzle-orm'
import { db } from '#/db'
import { paymentTransaction, webhookEvent } from '#/db/schema'
import { getProvider } from '#/server/payments/registry'
import { synchronizePayment } from '#/server/payments/payments.server'

export const Route = createFileRoute('/api/webhooks/saspay')({ server: { handlers: { POST: async ({ request }) => {
  const raw = await request.text()
  try {
    const event = await getProvider('saspay').parseWebhook(raw, request.headers)
    const [seen] = await db.select().from(webhookEvent).where(eq(webhookEvent.eventId, event.eventId)).limit(1)
    if (seen) return new Response('ok')
    await db.insert(webhookEvent).values({ id: crypto.randomUUID(), provider: 'saspay', eventId: event.eventId })
    const rows = await db.select().from(paymentTransaction).where(eq(paymentTransaction.providerReference, event.providerReference)).limit(1)
    if (!rows[0]) return new Response('ok')
    if (rows[0].status === 'success' || rows[0].status === 'failed') return new Response('ok')
    await synchronizePayment(rows[0])
    return new Response('ok')
  } catch (error) {
    console.error('[webhook] SasPay invalide:', error instanceof Error ? error.message : 'validation')
    return new Response('invalid', { status: 403 })
  }
} } } })
