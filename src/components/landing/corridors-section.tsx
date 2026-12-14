import { ArrowRight } from 'lucide-react'
import {
  DEFAULT_CORRIDOR_STATUS,
  LANDING_CONTENT,
  LANDING_CORRIDORS,
} from './landing-content'

export function CorridorsSection() {
  return (
    <section
      id={LANDING_CONTENT.corridors.id}
      className="scroll-mt-20 px-4 py-8 sm:px-6 sm:py-10"
    >
      <div className="mx-auto max-w-5xl">
        <h2 className="text-2xl font-bold tracking-tight text-base-content sm:text-3xl">
          {LANDING_CONTENT.corridors.title}
        </h2>

        <ul className="mt-5 grid gap-3 sm:grid-cols-3 sm:gap-4">
          {LANDING_CORRIDORS.map((corridor) => {
            const status = corridor.status ?? DEFAULT_CORRIDOR_STATUS
            const isTesting = status === 'En test'

            return (
              <li
                key={corridor.id}
                className="card border border-base-200 bg-base-100 shadow-sm"
              >
                <div className="card-body gap-3 p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold tracking-wider text-base-content/60">
                      {corridor.fromCode} → {corridor.toCode}
                    </span>
                    <span
                      className={`badge badge-sm font-semibold ${
                        isTesting
                          ? 'badge-warning'
                          : 'badge-ghost border border-base-300'
                      }`}
                    >
                      {status}
                    </span>
                  </div>

                  <p className="font-display flex flex-wrap items-center gap-1.5 text-base font-bold text-base-content">
                    <span>{corridor.from}</span>
                    <ArrowRight
                      className="size-4 shrink-0 text-warning"
                      aria-hidden="true"
                    />
                    <span className="sr-only">
                      {LANDING_CONTENT.corridors.arrowSrLabel}
                    </span>
                    <span>{corridor.to}</span>
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
