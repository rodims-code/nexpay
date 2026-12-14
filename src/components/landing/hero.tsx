import { ArrowRight } from 'lucide-react'
import { LANDING_CONTENT } from './landing-content'

export function HeroSection() {
  return (
    <section className="px-4 pt-24 pb-8 sm:px-6 sm:pt-30 sm:pb-12">
      <div className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center rounded-full border border-warning/40 bg-warning/20 px-3 py-1 text-xs font-bold text-base-content">
          {LANDING_CONTENT.hero.badge}
        </span>

        <h1 className="mt-4 text-3xl font-black leading-[1.08] tracking-tight text-balance text-base-content sm:text-5xl lg:text-6xl">
          {LANDING_CONTENT.hero.title}
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-base-content/75 sm:text-lg">
          {LANDING_CONTENT.hero.subtitle}
        </p>

        <div className="mt-6 flex justify-center">
          <a
            href={LANDING_CONTENT.hero.ctaHref}
            className="btn btn-primary btn-md rounded-xl font-bold sm:btn-lg"
          >
            {LANDING_CONTENT.hero.ctaLabel}
            <ArrowRight className="size-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  )
}
