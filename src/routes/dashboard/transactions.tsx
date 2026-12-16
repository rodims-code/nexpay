import { createFileRoute, Link } from '@tanstack/react-router'
import {
  CheckCircle2,
  Clock3,
  Loader2,
  RefreshCw,
  Search,
  TriangleAlert,
  XCircle,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { Transaction } from '#/db/schema'
import { DashboardLayout } from '#/components/dashboard/dashboard-layout'
import { getTransactions } from '#/lib/transactions.functions'

export const Route = createFileRoute('/dashboard/transactions')({
  component: TransactionsPage,
})

const statusMeta: Record<
  string,
  { label: string; className: string; icon: typeof Clock3 }
> = {
  created: { label: 'Créé', className: 'badge-ghost', icon: Clock3 },
  payment_pending: {
    label: 'Paiement en attente',
    className: 'badge-warning',
    icon: Clock3,
  },
  paid: { label: 'Paiement reçu', className: 'badge-info', icon: CheckCircle2 },
  payout_pending: {
    label: 'Versement en cours',
    className: 'badge-primary',
    icon: Loader2,
  },
  paid_out: { label: 'Versé', className: 'badge-success', icon: CheckCircle2 },
  payment_failed: {
    label: 'Paiement refusé',
    className: 'badge-error',
    icon: XCircle,
  },
  payout_failed: {
    label: 'Versement échoué',
    className: 'badge-error',
    icon: TriangleAlert,
  },
  manual_settlement: {
    label: 'À régler manuellement',
    className: 'badge-error',
    icon: TriangleAlert,
  },
}

function TransactionsPage() {
  const [items, setItems] = useState<Transaction[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setError('')
    try {
      setItems(await getTransactions())
    } catch (value) {
      setError(
        value instanceof Error
          ? value.message
          : 'Impossible de charger les transactions',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => void load(), 30000)
    return () => window.clearInterval(timer)
  }, [])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return items
    return items.filter((item) =>
      [
        item.recipientName,
        item.recipientPhone,
        item.reference,
        item.status,
      ].some((value) => value.toLowerCase().includes(query)),
    )
  }, [items, search])

  return (
    <DashboardLayout title="Transactions" eyebrow="Historique des transferts">
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="input input-bordered flex w-full max-w-md items-center gap-2 rounded-2xl bg-base-100">
            <Search className="size-4 text-base-content/45" />
            <input
              className="grow bg-transparent text-sm outline-none"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Rechercher une transaction"
            />
          </label>
          <button
            type="button"
            className="btn btn-outline rounded-2xl"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />{' '}
            Actualiser
          </button>
        </div>

        {error && (
          <div role="alert" className="alert alert-error rounded-2xl">
            <XCircle className="size-4" />
            <span>{error}</span>
          </div>
        )}
        {loading && items.length === 0 && (
          <div className="flex justify-center py-16">
            <span className="loading loading-spinner loading-lg text-primary" />
          </div>
        )}
        {!loading && filtered.length === 0 && (
          <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 px-5 py-16 text-center">
            <h2 className="font-display text-lg font-bold">
              Aucune transaction
            </h2>
            <p className="mt-2 text-sm text-base-content/60">
              Vos envois apparaîtront ici après leur création.
            </p>
            <Link
              to="/dashboard/send"
              className="btn btn-primary mt-6 rounded-2xl"
            >
              Nouvel envoi
            </Link>
          </div>
        )}
        {filtered.length > 0 && (
          <div className="overflow-x-auto rounded-3xl border border-base-300 bg-base-100 shadow-sm">
            <table className="table">
              <thead>
                <tr>
                  <th>Destinataire</th>
                  <th>Référence</th>
                  <th>Montant</th>
                  <th>Statut</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <TransactionRow key={item.id} item={item} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}

function TransactionRow({ item }: { item: Transaction }) {
  const meta = statusMeta[item.status] ?? statusMeta.created
  const Icon = meta.icon
  return (
    <tr className="hover">
      <td>
        <div className="font-bold">{item.recipientName}</div>
        <div className="font-mono text-xs text-base-content/55">
          {maskPhone(item.recipientPhone)}
        </div>
      </td>
      <td className="font-mono text-xs text-base-content/60">
        {item.reference}
      </td>
      <td className="whitespace-nowrap font-bold">
        {formatAmount(item.amount)} {displayCurrency(item.currency)}
      </td>
      <td>
        <span
          className={`badge badge-sm gap-1 rounded-full font-semibold ${meta.className}`}
        >
          <Icon
            className={`size-3 ${item.status === 'payout_pending' ? 'animate-spin' : ''}`}
          />
          {meta.label}
        </span>
      </td>
      <td className="whitespace-nowrap text-xs text-base-content/60">
        {new Intl.DateTimeFormat('fr-FR', {
          dateStyle: 'short',
          timeStyle: 'short',
        }).format(new Date(item.createdAt))}
      </td>
    </tr>
  )
}

function maskPhone(phone: string) {
  return phone.length > 6
    ? `${phone.slice(0, 3)}••••${phone.slice(-2)}`
    : '••••'
}
function formatAmount(value: string) {
  return new Intl.NumberFormat('fr-FR').format(Number(value))
}
function displayCurrency(value: string) {
  return value === 'XOF' || value === 'XAF' ? 'FCFA' : value
}
