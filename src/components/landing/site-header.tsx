import { Link } from '@tanstack/react-router'
import { Menu, X } from 'lucide-react'
import { useId, useState } from 'react'
import { LANDING_CONTENT } from './landing-content'

export function SiteHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const mobileMenuId = useId()

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-base-200/70 bg-base-100/90 backdrop-blur-xl">
      <a
        href="#contenu-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-base-100 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-base-content focus:shadow-lg focus:outline-2 focus:outline-primary"
      >
        {LANDING_CONTENT.header.skipToContent}
      </a>

      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <img
            src={LANDING_CONTENT.brand.logoSrc}
            alt={LANDING_CONTENT.brand.logoAlt}
            width={34}
            height={34}
            className="size-8 object-contain sm:size-9"
          />
          <span className="font-display text-sm font-bold uppercase tracking-[0.22em] text-base-content">
            {LANDING_CONTENT.brand.name}
          </span>
        </Link>

        <nav
          aria-label={LANDING_CONTENT.header.navAriaLabel}
          className="flex items-center gap-2 sm:gap-4"
        >
          <ul className="hidden items-center gap-1 md:flex">
            {LANDING_CONTENT.header.navLinks.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="rounded-full px-3 py-2 text-sm font-semibold text-base-content/80 transition hover:bg-base-200/80 hover:text-base-content focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>

          <Link
            to={LANDING_CONTENT.header.loginTo}
            className="btn btn-ghost btn-sm hidden rounded-xl font-semibold sm:inline-flex"
          >
            {LANDING_CONTENT.header.loginLabel}
          </Link>

          <a
            href={LANDING_CONTENT.header.ctaHref}
            className="btn btn-primary btn-sm rounded-xl px-3 text-xs font-bold whitespace-nowrap sm:px-4 sm:text-sm"
          >
            {LANDING_CONTENT.header.ctaLabel}
          </a>

          <button
            type="button"
            className="btn btn-ghost btn-square btn-sm rounded-xl md:hidden"
            aria-expanded={mobileMenuOpen}
            aria-controls={mobileMenuId}
            aria-label={
              mobileMenuOpen
                ? LANDING_CONTENT.header.menuCloseLabel
                : LANDING_CONTENT.header.menuOpenLabel
            }
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>

          {mobileMenuOpen && (
            <div
              id={mobileMenuId}
              className="absolute inset-x-0 top-16 border-b border-base-200 bg-base-100 px-4 py-3 shadow-xl md:hidden"
            >
              <ul className="flex flex-col gap-1">
                {LANDING_CONTENT.header.navLinks.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-base-content hover:bg-base-200"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
                <li className="mt-1 border-t border-base-200 pt-2">
                  <Link
                    to={LANDING_CONTENT.header.loginTo}
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn btn-outline btn-sm w-full rounded-xl font-semibold"
                  >
                    {LANDING_CONTENT.header.loginLabel}
                  </Link>
                </li>
              </ul>
            </div>
          )}
        </nav>
      </div>
    </header>
  )
}
