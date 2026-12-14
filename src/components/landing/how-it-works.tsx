import { Banknote, MapPin, Smartphone } from 'lucide-react'
import { LANDING_CONTENT } from './landing-content'

const STEP_ICONS = {
  corridor: MapPin,
  amount: Banknote,
  receive: Smartphone,
} as const

export function HowItWorksSection() {
  return (
    <section
      id={LANDING_CONTENT.howItWorks.id}
      className="scroll-mt-20 px-4 py-8 sm:px-6 sm:py-10"
    >
      <div className="mx-auto max-w-5xl">
        <h2 className="text-2xl font-bold tracking-tight text-base-content sm:text-3xl">
          {LANDING_CONTENT.howItWorks.title}
        </h2>

        <ol className="mt-5 grid gap-3 sm:grid-cols-3 sm:gap-4">
          {LANDING_CONTENT.howItWorks.steps.map((step, index) => {
            const Icon = STEP_ICONS[step.id]
            return (
              <li
                key={step.id}
                className="card border border-base-200 bg-base-100 shadow-sm"
              >
                <div className="card-body flex-row items-center gap-3.5 p-4 sm:flex-col sm:items-start sm:gap-3 sm:p-5">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning/20 text-base-content">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold tracking-wider text-base-content/50">
                      0{index + 1}
                    </div>
                    <p className="font-display text-base font-bold text-base-content sm:text-lg">
                      {step.label}
                    </p>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
