import { createFileRoute, Link } from '@tanstack/react-router'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { getPaymentReturnStatus } from '#/lib/payments.functions'

export const Route = createFileRoute('/payment/return')({
  validateSearch: (search: Record<string, unknown>) => ({
    paymentId: typeof search.paymentId === 'string' ? search.paymentId : '',
  }),
  component: PaymentReturnPage,
})

type FollowUpStatus =
  | 'loading'
  | 'pending'
  | 'paid'
  | 'payout_pending'
  | 'paid_out'
  | 'manual'
  | 'failed'
  | 'timeout'
  | 'error'

const intervals = [2000, 3000, 5000, 10000]
const maxDuration = 120000

function PaymentReturnPage() {
  const { paymentId } = Route.useSearch()
  const [status, setStatus] = useState<FollowUpStatus>('loading')
  const [checks, setChecks] = useState(0)
  const [lastCheckedAt, setLastCheckedAt] = useState<Date | null>(null)

  const title = useMemo(
    () =>
      ({
        loading: 'Vérification en cours',
        pending: 'Paiement en attente de confirmation',
        paid: 'Paiement reçu, versement à préparer',
        payout_pending: 'Paiement reçu, versement en cours',
        paid_out: 'Versement effectué',
        manual: 'Versement échoué : à régler',
        failed: 'Paiement refusé',
        timeout: 'Toujours en attente',
        error: 'Paiement introuvable',
      })[status],
    [status],
  )

  const message = useMemo(
    () =>
      ({
        loading: 'Nous vérifions le statut côté serveur auprès de SasPay.',
        pending:
          'Le paiement est en attente de confirmation sur votre téléphone.',
        paid: 'Le paiement est confirmé côté serveur.',
        payout_pending:
          'Le paiement est confirmé et le versement est en cours.',
        paid_out: 'Le paiement et le versement sont confirmés.',
        manual:
          'Le paiement est confirmé, mais le versement doit être réglé manuellement.',
        failed:
          'Le paiement a été refusé. Vous pouvez effectuer un nouvel envoi.',
        timeout:
          'Le statut n’est pas final après deux minutes. Vous pouvez quitter cette page : le statut sera mis à jour dans Transactions.',
        error:
          'Impossible de retrouver ce paiement. Consultez vos transactions.',
      })[status],
    [status],
  )

  useEffect(() => {
    let cancelled = false
    const startedAt = Date.now()
    let timer: number | undefined

    async function check() {
      if (!paymentId) {
        setStatus('error')
        return
      }
      try {
        const result = await getPaymentReturnStatus({ data: { paymentId } })
        if (cancelled) return
        setChecks((value) => value + 1)
        setLastCheckedAt(new Date())
        const transferStatus = result.transferStatus
        if (transferStatus === 'manual_settlement') return setStatus('manual')
        if (transferStatus === 'paid_out') return setStatus('paid_out')
        if (transferStatus === 'payout_pending')
          return setStatus('payout_pending')
        if (transferStatus === 'paid') return setStatus('paid')
        if (
          result.status === 'failed' ||
          result.status === 'cancelled' ||
          transferStatus === 'payment_failed'
        )
          return setStatus('failed')
        if (Date.now() - startedAt >= maxDuration) return setStatus('timeout')
        setStatus('pending')
        const delay = intervals[Math.min(checks, intervals.length - 1)]
        timer = window.setTimeout(check, delay)
      } catch {
        if (!cancelled) setStatus('error')
      }
    }
    void check()
    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
    }
  }, [paymentId])

  const isFinal = ['paid_out', 'manual', 'failed', 'timeout', 'error'].includes(
    status,
  )

  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center px-5 py-10">
      <section className="w-full rounded-3xl border border-base-300 bg-base-100 p-6 text-center shadow-sm sm:p-8">
        <StatusIcon status={status} />
        <h1 className="mt-5 font-display text-2xl font-bold tracking-tight">
          {title}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-base-content/70">
          {message}
        </p>
        {lastCheckedAt && !isFinal && (
          <p className="mt-3 text-xs text-base-content/50">
            Vérifications : {checks}
          </p>
        )}
        <div className="mt-8 grid gap-2 sm:grid-cols-3">
          {status === 'timeout' && (
            <button
              type="button"
              className="btn btn-outline rounded-2xl"
              onClick={() => window.location.reload()}
            >
              Vérifier maintenant
            </button>
          )}
          <Link
            to="/dashboard/transactions"
            className="btn btn-primary rounded-2xl"
          >
            Voir mes transactions
          </Link>
          {(isFinal || status === 'failed') && (
            <Link to="/dashboard/send" className="btn btn-outline rounded-2xl">
              Nouvel envoi
            </Link>
          )}
        </div>
      </section>
    </main>
  )
}

function StatusIcon({ status }: { status: FollowUpStatus }) {
  if (
    status === 'loading' ||
    status === 'pending' ||
    status === 'payout_pending'
  )
    return (
      <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-warning/15 text-warning">
        <Clock className="size-10" />
      </div>
    )
  if (status === 'paid_out')
    return (
      <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-success/15 text-success">
        <CheckCircle2 className="size-10" />
      </div>
    )
  if (status === 'failed' || status === 'manual')
    return (
      <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-error/15 text-error">
        <XCircle className="size-10" />
      </div>
    )
  if (status === 'paid')
    return (
      <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-info/15 text-info">
        <Loader2 className="size-10" />
      </div>
    )
  return (
    <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-base-200 text-base-content/60">
      <AlertCircle className="size-10" />
    </div>
  )
}
