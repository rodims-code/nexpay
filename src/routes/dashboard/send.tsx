import { createFileRoute, Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FlaskConical,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { DashboardLayout } from '#/components/dashboard/dashboard-layout'
import { PhoneInput } from '#/components/auth/PhoneInput'
import {
  createPayment,
  getPaymentRoutes,
  getSandboxData,
} from '#/lib/payments.functions'
import { getRecentRecipients } from '#/lib/transactions.functions'
import { countryConfig, paymentConfig } from '#/server/payments/config'
import { sendContent as content } from './send.content'

export const Route = createFileRoute('/dashboard/send')({ component: SendPage })

function formatMoney(value: string, currency: string) {
  if (!value) return `0,00 ${currency}`
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(Number(value))
}

function formatInput(value: string) {
  if (!value) return ''
  const [integer, decimals] = value.split('.')
  const formatted = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 0,
  }).format(Number(integer || 0))
  return decimals === undefined ? formatted : `${formatted},${decimals}`
}

function formatLimit(value: string) {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(
    Number(value),
  )
}

function SendPage() {
  const [contacts, setContacts] = useState<{ name: string; phone: string }[]>(
    [],
  )
  const [sandbox, setSandbox] =
    useState<Awaited<ReturnType<typeof getSandboxData>>>(null)
  const [country, setCountry] = useState(paymentConfig.routes[0]?.country ?? '')
  const [recipientCountry, setRecipientCountry] = useState(
    paymentConfig.routes[1]?.country ?? paymentConfig.routes[0]?.country ?? '',
  )
  const [network, setNetwork] = useState(paymentConfig.routes[0]?.network ?? '')
  const [recipientNetwork, setRecipientNetwork] = useState(
    paymentConfig.routes[0]?.network ?? '',
  )
  const [routes, setRoutes] = useState(paymentConfig.routes)
  const [transferMode, setTransferMode] = useState<'same' | 'cross'>('same')
  const [senderPhone, setSenderPhone] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    crypto.randomUUID(),
  )
  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [state, setState] = useState<'idle' | 'pending' | 'success' | 'failed'>(
    'idle',
  )
  const [error, setError] = useState('')

  useEffect(() => {
    getRecentRecipients()
      .then(setContacts)
      .catch(() => {})
    getSandboxData()
      .then(setSandbox)
      .catch(() => {})
    getPaymentRoutes()
      .then(setRoutes)
      .catch(() => {})
  }, [])

  const route =
    routes.find(
      (item) => item.country === country && item.network === network,
    ) ?? routes[0]
  const countries = useMemo(
    () => [...new Map(routes.map((item) => [item.country, item])).values()],
    [routes],
  )
  const currency = route?.currency ?? ''
  const recipientRoutes = routes.filter(
    (item) =>
      item.country === (transferMode === 'same' ? country : recipientCountry) &&
      (item.payout !== false ||
        (paymentConfig.environment === 'sandbox' && item.testOnly)),
  )
  const min = route?.minimumAmount ?? paymentConfig.minimumAmount
  const max = route?.maximumAmount ?? paymentConfig.maximumAmount
  const hasAmount = amount.length > 0
  const amountIsValid =
    hasAmount &&
    (!min || Number(amount) >= Number(min)) &&
    (!max || Number(amount) <= Number(max))
  const formIsValid = Boolean(
    transferMode === 'same' &&
    Boolean(
      route &&
      recipientRoutes.some((item) => item.network === recipientNetwork) &&
      senderPhone.trim() &&
      recipient.trim() &&
      amountIsValid,
    ),
  )
  const helperText = !route
    ? content.chooseRoute
    : !amountIsValid
      ? content.enterAmount
      : !senderPhone.trim() || !recipient.trim()
        ? content.fillFields
        : ''

  async function submit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setState('pending')
    try {
      const result = await createPayment({
        data: {
          amount,
          recipientName:
            contacts.find((item) => item.phone === recipient)?.name ??
            'Nouveau numéro',
          recipientPhone: recipient,
          senderPhone,
          senderNetwork: network,
          recipientNetwork,
          country,
          idempotencyKey,
        },
      })
      if (result.checkoutUrl) window.location.href = result.checkoutUrl
      else
        window.location.href = `/payment/return?paymentId=${encodeURIComponent(result.paymentId)}`
    } catch (submitError) {
      setState('failed')
      setError((submitError as Error).message || 'Paiement impossible')
      setLoading(false)
    }
  }

  if (state === 'pending' && loading) {
    return (
      <DashboardLayout title={content.title}>
        <StatusPanel
          icon={<Loader2 className="size-8 animate-spin text-primary" />}
          title={content.pending}
          text="Ne fermez pas cette fenêtre."
        />
      </DashboardLayout>
    )
  }

  if (state === 'success') {
    return (
      <DashboardLayout title={content.title}>
        <StatusPanel
          icon={<CheckCircle2 className="size-8 text-success" />}
          title={content.success}
          text={`${formatMoney(amount, currency)} · ${recipient}`}
        >
          <button
            type="button"
            className="btn btn-primary w-full"
            onClick={() => {
              setState('idle')
              setAmount('')
              setIdempotencyKey(crypto.randomUUID())
            }}
          >
            {content.newTransfer}
          </button>
          <Link to="/dashboard/transactions" className="btn btn-ghost w-full">
            {content.viewTransaction}
          </Link>
        </StatusPanel>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title={content.title}>
      <div className="mx-auto w-full max-w-[36rem] space-y-4 pb-8">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/dashboard"
            className="btn btn-ghost btn-sm rounded-xl px-2 text-base-content/65"
          >
            <ArrowLeft className="size-4" />
            {content.back}
          </Link>
          {sandbox && (
            <span className="badge badge-warning badge-outline gap-1.5 text-[11px]">
              <FlaskConical className="size-3" />
              {content.testMode}
            </span>
          )}
        </div>

        <section className="rounded-[1.5rem] border border-base-300 bg-base-100 p-5 shadow-sm sm:p-7">
          {error && (
            <div
              role="alert"
              aria-live="polite"
              className="alert alert-error mb-5 rounded-2xl py-3 text-sm"
            >
              <XCircle className="size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {routes.length === 0 ? (
            <div
              role="status"
              className="alert alert-warning rounded-2xl text-sm"
            >
              {content.unavailable}
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-6">
              <div className="join w-full" aria-label="Type de trajet">
                <button
                  type="button"
                  className={`btn join-item flex-1 rounded-l-xl ${transferMode === 'same' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setTransferMode('same')}
                >
                  Même pays
                </button>
                <button
                  type="button"
                  className={`btn join-item flex-1 rounded-r-xl ${transferMode === 'cross' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setTransferMode('cross')}
                >
                  Autre pays
                </button>
              </div>
              {transferMode === 'cross' && (
                <div
                  role="status"
                  className="alert alert-info rounded-2xl text-sm"
                >
                  Les trajets entre pays sont bientôt disponibles. La
                  documentation SasPay ne confirme pas encore ce parcours pour
                  votre compte.
                </div>
              )}
              <fieldset className="space-y-3">
                <legend className="text-base font-bold">Trajet</legend>
                <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                  <label className="form-control">
                    <span className="label py-0 pb-1 text-xs text-base-content/60">
                      {content.from}
                    </span>
                    <select
                      aria-label={content.from}
                      className="select select-bordered min-h-11 w-full rounded-xl bg-base-100"
                      value={country}
                      onChange={(event) => {
                        const nextCountry = event.target.value
                        setCountry(nextCountry)
                        if (transferMode === 'same') {
                          setRecipientCountry(nextCountry)
                        }
                      }}
                    >
                      <option value="">{content.countryPlaceholder}</option>
                      {countries.map((item) => (
                        <option key={item.country} value={item.country}>
                          {item.countryName ??
                            countryConfig[
                              item.country as keyof typeof countryConfig
                            ]?.name ??
                            item.country}
                        </option>
                      ))}
                    </select>
                  </label>
                  <ArrowRight className="mb-3 size-4 text-base-content/35" />
                  <label className="form-control">
                    <span className="label py-0 pb-1 text-xs text-base-content/60">
                      {content.to}
                    </span>
                    <select
                      aria-label={content.to}
                      className="select select-bordered min-h-11 w-full rounded-xl bg-base-100"
                      value={
                        transferMode === 'same' ? country : recipientCountry
                      }
                      onChange={(event) => {
                        if (transferMode === 'same') {
                          setCountry(event.target.value)
                        } else {
                          setRecipientCountry(event.target.value)
                        }
                      }}
                    >
                      <option value="">{content.countryPlaceholder}</option>
                      {countries.map((item) => (
                        <option key={item.country} value={item.country}>
                          {item.countryName ??
                            countryConfig[
                              item.country as keyof typeof countryConfig
                            ]?.name ??
                            item.country}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </fieldset>

              <label className="form-control gap-2">
                <span className="label p-0">
                  <span className="label-text font-bold">{content.sender}</span>
                </span>
                <PhoneInput
                  id="sender-phone"
                  name="senderPhone"
                  countryCode={country}
                  value={senderPhone}
                  onChange={setSenderPhone}
                  placeholder={content.senderPlaceholder}
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="form-control gap-1.5">
                    <span className="label p-0">
                      <span className="label-text text-xs font-semibold">
                        Réseau expéditeur
                      </span>
                    </span>
                    <select
                      aria-label="Réseau de l’expéditeur"
                      className="select select-bordered min-h-11 rounded-xl bg-base-100"
                      value={network}
                      onChange={(event) => setNetwork(event.target.value)}
                    >
                      {routes
                        .filter(
                          (item) =>
                            item.country === country && item.payin !== false,
                        )
                        .map((item) => (
                          <option key={item.network} value={item.network}>
                            {item.networkName ?? item.network}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className="form-control gap-1.5">
                    <span className="label p-0">
                      <span className="label-text text-xs font-semibold">
                        Réseau destinataire
                      </span>
                    </span>
                    <select
                      aria-label="Réseau du destinataire"
                      className="select select-bordered min-h-11 rounded-xl bg-base-100"
                      value={recipientNetwork}
                      onChange={(event) =>
                        setRecipientNetwork(event.target.value)
                      }
                      disabled={recipientRoutes.length === 0}
                    >
                      {recipientRoutes.map((item) => (
                        <option key={item.network} value={item.network}>
                          {item.networkName ?? item.network}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {recipientRoutes.length === 0 && (
                  <p className="text-xs text-warning">
                    Aucun réseau de versement disponible pour ce trajet.
                  </p>
                )}
              </label>

              <label className="form-control gap-2">
                <span className="label p-0">
                  <span className="label-text font-bold">
                    {content.recipient}
                  </span>
                </span>
                <PhoneInput
                  id="recipient-phone"
                  name="recipientPhone"
                  countryCode={
                    transferMode === 'same' ? country : recipientCountry
                  }
                  value={recipient}
                  onChange={setRecipient}
                  list="recipient-options"
                  placeholder={content.recipientPlaceholder}
                />
                <datalist id="recipient-options">
                  {contacts.map((item) => (
                    <option key={item.phone} value={item.phone}>
                      {item.name}
                    </option>
                  ))}
                </datalist>
              </label>

              <label className="form-control gap-2">
                <span className="label p-0">
                  <span className="label-text font-bold">{content.amount}</span>
                </span>
                <div className="join w-full">
                  <input
                    required
                    aria-label={content.amount}
                    autoComplete="off"
                    inputMode="decimal"
                    type="text"
                    placeholder={content.amountPlaceholder}
                    className="input input-bordered join-item min-h-16 min-w-0 flex-1 rounded-l-xl bg-base-100 text-3xl font-extrabold tracking-tight"
                    value={formatInput(amount)}
                    onChange={(event) =>
                      setAmount(
                        event.target.value
                          .replace(/[^\d.,]/g, '')
                          .replace(',', '.'),
                      )
                    }
                  />
                  <span className="join-item flex min-h-16 items-center rounded-r-xl border border-l-0 border-base-300 bg-base-200 px-3 text-sm font-bold text-base-content/65">
                    {currency === 'XOF' || currency === 'XAF'
                      ? 'FCFA'
                      : currency || '—'}
                  </span>
                </div>
                <span className="label px-0 pt-1 text-xs text-base-content/50">
                  {min && Number(min) > 0
                    ? `Minimum : ${formatLimit(min)} `
                    : ''}
                  {max ? `Maximum : ${formatLimit(max)} ` : ''}
                  {currency === 'XOF' || currency === 'XAF' ? 'FCFA' : currency}
                </span>
              </label>

              {amountIsValid && (
                <div className="space-y-3 rounded-2xl border border-base-200 bg-base-200/50 p-4 text-sm">
                  <div className="flex justify-between">
                    <span>{content.youPay}</span>
                    <span className="font-medium">
                      {formatMoney(amount, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base-content/70">
                    <span>{content.fees}</span>
                    <span className="font-medium">{content.feesPending}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold">
                    <span>{content.total}</span>
                    <span className="text-primary">
                      {formatMoney(amount, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{content.receives}</span>
                    <span className="font-medium">
                      {formatMoney(amount, currency)}
                    </span>
                  </div>
                </div>
              )}

              {state === 'failed' && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="flex items-center justify-between gap-3 rounded-xl bg-error/10 px-3 py-2 text-sm text-error"
                >
                  <span>{error || 'Envoi impossible.'}</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm text-error"
                    onClick={() => setState('idle')}
                  >
                    <RefreshCw className="size-3.5" />
                    {content.retry}
                  </button>
                </div>
              )}
              <div>
                <button
                  type="submit"
                  disabled={!formIsValid || loading}
                  className="btn btn-primary min-h-12 w-full rounded-xl text-base font-bold"
                >
                  {loading ? (
                    <span className="loading loading-spinner" />
                  ) : (
                    <>
                      {content.send}
                      {amountIsValid
                        ? ` · ${formatMoney(amount, currency)}`
                        : ''}
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </button>
                {helperText && (
                  <p className="mt-2 text-center text-xs text-base-content/50">
                    {helperText}
                  </p>
                )}
              </div>
            </form>
          )}
        </section>

        {sandbox && (
          <details className="rounded-2xl border border-base-200 bg-base-100 px-4 py-3 text-sm">
            <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
              <span>{content.testNumbers}</span>
              <ChevronDown className="size-4 text-base-content/45" />
            </summary>
            <ul className="mt-3 space-y-2 border-t border-base-200 pt-3 text-xs text-base-content/65">
              {sandbox.paymentNumbers.map((item) => (
                <li key={item.phone} className="flex justify-between gap-3">
                  <code className="font-mono text-base-content">
                    {item.phone}
                  </code>
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </DashboardLayout>
  )
}

function StatusPanel({
  icon,
  title,
  text,
  children,
}: {
  icon: React.ReactNode
  title: string
  text: string
  children?: React.ReactNode
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-[32rem] items-center justify-center">
      <section className="w-full rounded-[2rem] border border-base-200 bg-base-100 p-7 text-center shadow-xl shadow-base-content/5">
        <div className="mb-4 flex justify-center">{icon}</div>
        <h1 className="font-display text-xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-base-content/60">{text}</p>
        {children && <div className="mt-6 space-y-2">{children}</div>}
      </section>
    </div>
  )
}
