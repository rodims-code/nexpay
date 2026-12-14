import { Link } from '@tanstack/react-router'
import { LANDING_CONTENT } from './landing-content'

export function SiteFooter() {
  return (
    <footer
      id={LANDING_CONTENT.footer.id}
      className="border-t border-base-200 bg-base-100/80 px-4 py-8 sm:px-6"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <img
              src={LANDING_CONTENT.brand.logoSrc}
              alt={LANDING_CONTENT.brand.logoAlt}
              width={26}
              height={26}
              className="size-6.5 object-contain"
            />
            <span className="font-display text-sm font-bold uppercase tracking-[0.2em] text-base-content">
              {LANDING_CONTENT.brand.name}
            </span>
          </div>
          <p className="text-xs text-base-content/65">
            {LANDING_CONTENT.footer.disclaimer}
          </p>
        </div>

        <nav
          aria-label={LANDING_CONTENT.footer.navAriaLabel}
          className="flex flex-wrap items-center gap-5 text-sm font-medium text-base-content/80"
        >
          <a
            href={LANDING_CONTENT.footer.contactHref}
            className="link link-hover"
          >
            {LANDING_CONTENT.footer.contactLabel}
          </a>
          <Link to={LANDING_CONTENT.footer.legalTo} className="link link-hover">
            {LANDING_CONTENT.footer.legalLabel}
          </Link>
        </nav>
      </div>
    </footer>
  )
}
