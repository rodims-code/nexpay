import { createFileRoute } from '@tanstack/react-router'

import { LANDING_CONTENT } from '#/components/landing/landing-content'
import { LandingPage } from '#/components/landing/landing-page'

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: LANDING_CONTENT.meta.title },
      { name: 'description', content: LANDING_CONTENT.meta.description },
    ],
  }),
  component: LandingPage,
})
