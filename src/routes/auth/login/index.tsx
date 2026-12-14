import { useState, type FormEvent } from 'react'
import { createFileRoute, useNavigate, Link } from '@tanstack/react-router'
import { AuthLayout } from '#/components/auth/AuthLayout'
import { AuthCard } from '#/components/auth/AuthCard'
import { PhoneInput } from '#/components/auth/PhoneInput'
import { PasswordInput } from '#/components/auth/PasswordInput'
import { FormField } from '#/components/auth/FormField'
import { LoadingButton } from '#/components/auth/LoadingButton'
import { ErrorMessage } from '#/components/auth/ErrorMessage'
import {
  loginSchema,
  SUPPORTED_COUNTRIES,
  sanitizePhone,
} from '#/components/auth/mockAuth'
import { authClient, phoneLoginEmail } from '#/lib/auth-client'
import { Lock } from 'lucide-react'

export const Route = createFileRoute('/auth/login/')({
  component: LoginComponent,
})

function LoginComponent() {
  const [phone, setPhone] = useState('')
  const [countryCode, setCountryCode] = useState('CG') // default to Congo
  const [callingCode, setCallingCode] = useState('+242')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [loading, setLoading] = useState(false)
  const [redirecting, setRedirecting] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)

  const navigate = useNavigate()

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(undefined)

    // Form schema validation
    const validation = loginSchema.safeParse({ countryCode, phone, password })
    if (!validation.success) {
      setError(validation.error.issues[0]?.message)
      return
    }

    const country = SUPPORTED_COUNTRIES.find((c) => c.code === countryCode)
    const effectiveCallingCode = country?.callingCode || callingCode || '+242'

    const sanitized = sanitizePhone(phone, effectiveCallingCode)
    const fullPhone = effectiveCallingCode + sanitized

    setLoading(true)
    try {
      const { error: signInError } = await authClient.signIn.email({
        email: phoneLoginEmail(fullPhone),
        password,
        rememberMe,
      })

      if (signInError) {
        setError('Numéro de téléphone ou mot de passe incorrect.')
        setLoading(false)
        return
      }

      // Afficher l'overlay de transition avant de naviguer
      setRedirecting(true)
      await navigate({ to: '/dashboard' })
    } catch (err) {
      setError('Une erreur de réseau est survenue. Veuillez réessayer.')
      setLoading(false)
    }
  }

  // Overlay de chargement post-login
  if (redirecting) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-base-100">
        <img src="/images/nexpay-icon.png" alt="NexPay" className="size-16 animate-pulse" />
        <div className="text-center">
          <p className="font-display text-xl font-bold tracking-tight text-base-content">
            Chargement de votre espace…
          </p>
          <p className="mt-1 text-sm text-base-content/50">
            Préparation de votre tableau de bord NexPay
          </p>
        </div>
        <span className="loading loading-ring loading-lg text-primary" />
      </div>
    )
  }

  return (
    <AuthLayout
      heroEyebrow="Connexion"
      heroImageSrc="/images/afro-friends-having-fun-together-while-drinking-fruit-juice.jpg"
      logoNexPaySrc="/images/nexpay.png"
      logoNexPayAlt="Logo de NexPay"
      iconNexpaySrc="/images/nexpay-icon.png"
      
      heroImageAlt="Femme utilisant son téléphone pendant sa journée"
      heroTitle={
        <>
          Un seul compte, 
          <br />
          tous les réseaux.
        </>
      }
      heroDescription="Frais et taux affichés avant chaque envoi."
    >
      <AuthCard
        title="RAVI DE VOUS REVOIR 😁"
        subtitle="Connectez-vous pour continuer vers votre espace NexPay."
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <FormField
            label="Numéro de téléphone"
            required
            error={error && error.includes('téléphone') ? error : undefined}
          >
            <PhoneInput
              countryCode={countryCode}
              phoneNumber={phone}
              onCountryChange={(code) => {
                setCountryCode(code)
                setError(undefined)
              }}
              onCallingCodeChange={(code) => {
                setCallingCode(code)
                setError(undefined)
              }}
              onPhoneChange={(val) => {
                setPhone(val)
                setError(undefined)
              }}
              disabled={loading}
              error={error && error.includes('téléphone') ? true : false}
            />
          </FormField>

          <FormField
            label="Mot de passe"
            required
            error={error && error.includes('passe') ? error : undefined}
          >
            <PasswordInput
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setError(undefined)
              }}
              disabled={loading}
              placeholder="Saisissez votre mot de passe"
              error={error && error.includes('passe') ? true : false}
            />
          </FormField>

          {error &&
            !error.includes('téléphone') &&
            !error.includes('passe') && <ErrorMessage message={error} />}

          <div className="flex items-center justify-between text-sm">
            <label className="label cursor-pointer justify-start gap-2 py-0">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="checkbox checkbox-primary checkbox-xs rounded-md"
                disabled={loading}
              />
              <span className="label-text font-bold text-base-content/55">
                Se souvenir de moi
              </span>
            </label>

{/*             <Link
              to="/auth/forgot-password"
              className="link link-primary font-bold hover:underline"
            >
              Mot de passe oublié ?
            </Link> */}
          </div>

          <LoadingButton
            type="submit"
            loading={loading}
            className="w-full btn-md"
          >
            Se connecter
          </LoadingButton>

          <div className="text-center text-sm font-semibold text-base-content/60">
            Nouveau sur NexPay ? Les inscriptions ouvrent bientôt. Rejoignez la liste d'attente pour tester en premier.{' '}
{/*             <Link to="/auth/register" className="link link-primary font-bold">
              Créer un compte
            </Link> */}
          </div>

          {/* Security lock indicator */}
          <div className="flex items-center justify-center gap-1.5 pt-2 text-[11px] text-base-content/40 font-bold">
            <Lock className="size-3.5 stroke-[2.5]" />
            <span>Votre connexion est entièrement sécurisée.</span>
          </div>
        </form>
      </AuthCard>
    </AuthLayout>
  )
}
