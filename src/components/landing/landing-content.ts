export type CorridorStatus = 'En test' | 'Bientôt'

export interface CorridorConfig {
  id: string
  from: string
  fromCode: string
  to: string
  toCode: string
  status?: CorridorStatus
}

export const DEFAULT_CORRIDOR_STATUS: CorridorStatus = 'En test'

/**
 * Configuration unique des trajets affichés sur la page d'accueil.
 * Modifiez ce tableau pour ajouter, retirer ou changer le statut d'un trajet sans toucher au JSX.
 */
export const LANDING_CORRIDORS: readonly CorridorConfig[] = [
  {
    id: 'cd-cg',
    from: 'RDC',
    fromCode: 'CD',
    to: 'Congo-Brazzaville',
    toCode: 'CG',
    status: 'En test',
  },
  {
    id: 'ci-sn',
    from: "Côte d'Ivoire",
    fromCode: 'CI',
    to: 'Sénégal',
    toCode: 'SN',
    status: 'En test',
  },
  {
    id: 'cd-ci',
    from: 'RDC',
    fromCode: 'CD',
    to: "Côte d'Ivoire",
    toCode: 'CI',
    status: 'En test',
  },
]

const PRIMARY_CTA_LABEL = "Rejoindre la liste d'attente"
const WAITLIST_ANCHOR = '#liste-attente'

/**
 * Textes centralisés de la page d'accueil NexPay.
 */
export const LANDING_CONTENT = {
  meta: {
    title: 'NexPay | Transferts mobile money en Afrique',
    description:
      "Envoyez de l'argent d'un pays africain à l'autre. Version de test, rejoignez la liste d'attente.",
  },
  brand: {
    name: 'NexPay',
    logoSrc: '/images/nexpay-icon.png',
    logoAlt: 'Logo NexPay',
  },
  header: {
    skipToContent: 'Aller au contenu',
    navAriaLabel: 'Navigation principale',
    menuOpenLabel: 'Ouvrir le menu',
    menuCloseLabel: 'Fermer le menu',
    navLinks: [
      { label: 'Comment ça marche', href: '#comment-ca-marche' },
      { label: 'Trajets', href: '#trajets' },
      { label: 'Contact', href: '#contact' },
    ],
    ctaLabel: PRIMARY_CTA_LABEL,
    ctaHref: WAITLIST_ANCHOR,
    loginLabel: 'Se connecter',
    loginTo: '/auth/login' as const,
  },
  hero: {
    badge: 'Version de test',
    title: "Envoyez de l'argent d'un pays africain à l'autre.",
    subtitle: 'De mobile money à mobile money, depuis votre téléphone.',
    ctaLabel: PRIMARY_CTA_LABEL,
    ctaHref: WAITLIST_ANCHOR,
  },
  howItWorks: {
    id: 'comment-ca-marche',
    title: 'Comment ça marche',
    steps: [
      { id: 'corridor', label: 'Choisissez le trajet' },
      { id: 'amount', label: 'Entrez le montant' },
      { id: 'receive', label: 'Le destinataire reçoit' },
    ] as const,
  },
  corridors: {
    id: 'trajets',
    title: 'Trajets',
    arrowSrLabel: 'vers',
  },
  waitlist: {
    id: 'liste-attente',
    title: "Liste d'attente",
    fieldLabel: 'E-mail ou numéro WhatsApp',
    fieldHint: 'Ex. nom@exemple.com ou +243 81 000 00 00',
    placeholder: 'nom@exemple.com ou +243...',
    submitLabel: PRIMARY_CTA_LABEL,
    submittingLabel: 'Enregistrement...',
    privacyNote:
      'Nous utilisons ceci uniquement pour vous prévenir du lancement.',
    messages: {
      required: 'Entrez un e-mail ou un numéro WhatsApp.',
      invalid:
        'Format invalide. Utilisez un e-mail ou un indicatif (+243, +225, +221, +242…).',
      success: "Vous êtes bien inscrit sur la liste d'attente.",
      duplicate: "Vous êtes déjà inscrit sur la liste d'attente.",
      rateLimited: 'Trop de tentatives. Réessayez dans une minute.',
      error: 'Enregistrement impossible pour le moment. Réessayez.',
    },
  },
  footer: {
    id: 'contact',
    navAriaLabel: 'Liens de pied de page',
    contactLabel: 'Contact',
    contactHref: 'mailto:hello@nexpay.africa',
    legalLabel: 'Mentions légales',
    legalTo: '/mentions-legales' as const,
    disclaimer: 'Version de test : aucun envoi réel pour le moment.',
  },
} as const
