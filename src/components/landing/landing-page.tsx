import { CorridorsSection } from './corridors-section'
import { HeroSection } from './hero'
import { HowItWorksSection } from './how-it-works'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'
import { WaitlistSection } from './waitlist-section'

export function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(circle_at_top,rgba(234,179,8,0.18),transparent_52%),radial-gradient(circle_at_80%_0%,rgba(249,115,22,0.14),transparent_34%)]"
      />
      <SiteHeader />
      <main id="contenu-principal" tabIndex={-1}>
        <HeroSection />
        <HowItWorksSection />
        <CorridorsSection />
        <WaitlistSection />
      </main>
      <SiteFooter />
    </div>
  )
}
