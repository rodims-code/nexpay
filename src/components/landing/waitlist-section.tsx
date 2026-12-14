import { AlertCircle, CheckCircle2 } from 'lucide-react'
import type { ChangeEvent, FormEvent } from 'react'
import { useId, useRef, useState } from 'react'
import { validateLandingContact } from '#/lib/landing-waitlist-validation'
import { joinLandingWaitlist } from '#/lib/waitlist.functions'
import { LANDING_CONTENT } from './landing-content'

type FormStatus = 'idle' | 'loading' | 'success' | 'duplicate' | 'error'

export function WaitlistSection() {
  const [contact, setContact] = useState('')
  const [website, setWebsite] = useState('')
  const [status, setStatus] = useState<FormStatus>('idle')
  const [feedback, setFeedback] = useState('')

  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = useId()
  const hintId = useId()
  const errorId = useId()

  const isError = status === 'error'
  const describedBy = isError ? `${hintId} ${errorId}` : hintId

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const nextValue = event.target.value
    setContact(nextValue)

    if (status === 'error') {
      const check = validateLandingContact(nextValue)
      if (check.success || !nextValue.trim()) {
        setStatus('idle')
        setFeedback('')
      }
    } else if (status === 'success' || status === 'duplicate') {
      setStatus('idle')
      setFeedback('')
    }
  }

  function handleBlur() {
    if (!contact.trim()) return

    const check = validateLandingContact(contact)
    if (!check.success) {
      setStatus('error')
      setFeedback(LANDING_CONTENT.waitlist.messages.invalid)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const check = validateLandingContact(contact)
    if (!check.success) {
      setStatus('error')
      setFeedback(
        check.reason === 'required'
          ? LANDING_CONTENT.waitlist.messages.required
          : LANDING_CONTENT.waitlist.messages.invalid,
      )
      inputRef.current?.focus()
      return
    }

    setStatus('loading')
    setFeedback('')

    try {
      const response = await joinLandingWaitlist({
        data: {
          contact: check.data.normalized,
          website,
        },
      })

      if (response.status === 'created') {
        setStatus('success')
        setFeedback(LANDING_CONTENT.waitlist.messages.success)
        setContact('')
        return
      }

      if (response.status === 'duplicate') {
        setStatus('duplicate')
        setFeedback(LANDING_CONTENT.waitlist.messages.duplicate)
        return
      }

      if (response.status === 'rate_limited') {
        setStatus('error')
        setFeedback(LANDING_CONTENT.waitlist.messages.rateLimited)
        return
      }

      setStatus('error')
      setFeedback(LANDING_CONTENT.waitlist.messages.invalid)
      inputRef.current?.focus()
    } catch {
      setStatus('error')
      setFeedback(LANDING_CONTENT.waitlist.messages.error)
    }
  }

  return (
    <section
      id={LANDING_CONTENT.waitlist.id}
      className="scroll-mt-20 px-4 py-8 sm:px-6 sm:py-12"
    >
      <div className="mx-auto max-w-xl">
        <div className="card rounded-3xl border border-warning/40 bg-base-100 shadow-xl shadow-base-300/15">
          <div className="card-body p-6 sm:p-8">
            <h2 className="text-2xl font-bold tracking-tight text-base-content sm:text-3xl">
              {LANDING_CONTENT.waitlist.title}
            </h2>

            <form
              className="mt-4 space-y-3"
              onSubmit={handleSubmit}
              noValidate
            >
              <input
                type="text"
                name="website"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
                tabIndex={-1}
                aria-hidden="true"
                autoComplete="off"
                className="sr-only"
              />

              <div className="space-y-1.5">
                <label
                  htmlFor={inputId}
                  className="block text-sm font-semibold text-base-content"
                >
                  {LANDING_CONTENT.waitlist.fieldLabel}
                </label>

                <p id={hintId} className="text-xs text-base-content/65">
                  {LANDING_CONTENT.waitlist.fieldHint}
                </p>

                <input
                  ref={inputRef}
                  id={inputId}
                  name="contact"
                  type="text"
                  inputMode="email"
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="send"
                  required
                  value={contact}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-invalid={isError ? 'true' : 'false'}
                  aria-describedby={describedBy}
                  placeholder={LANDING_CONTENT.waitlist.placeholder}
                  className={`input input-bordered min-h-12 w-full rounded-xl bg-base-100 text-base text-base-content ${
                    isError ? 'input-error' : 'border-base-300 focus:border-primary'
                  }`}
                />
              </div>

              <button
                type="submit"
                disabled={status === 'loading'}
                className="btn btn-primary min-h-12 w-full rounded-xl font-bold sm:w-auto sm:px-6"
              >
                {status === 'loading'
                  ? LANDING_CONTENT.waitlist.submittingLabel
                  : LANDING_CONTENT.waitlist.submitLabel}
              </button>

              <p className="text-xs text-base-content/65">
                {LANDING_CONTENT.waitlist.privacyNote}
              </p>

              <div role="status" aria-live="polite" className="min-h-6">
                {status === 'error' && feedback && (
                  <p
                    id={errorId}
                    className="flex items-center gap-2 rounded-xl bg-error/10 px-3 py-2 text-sm font-medium text-error"
                  >
                    <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                    <span>{feedback}</span>
                  </p>
                )}

                {(status === 'success' || status === 'duplicate') && feedback && (
                  <p
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${
                      status === 'success'
                        ? 'bg-success/15 text-base-content'
                        : 'bg-warning/20 text-base-content'
                    }`}
                  >
                    <CheckCircle2
                      className="size-4 shrink-0 text-success"
                      aria-hidden="true"
                    />
                    <span>{feedback}</span>
                  </p>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  )
}
