export const SANDBOX_CONFIG = { currency: 'XAF', environment: 'sandbox' } as const
export type PaymentTestNumber = { phone: string; result: 'success' | 'failed' | 'pending'; label: string }
export const PAYMENT_TEST_NUMBERS: PaymentTestNumber[] = [
  { phone: '0197234560', result: 'success', label: 'Succès (dernier chiffre 0)' },
  { phone: '0197234561', result: 'failed', label: 'Échec (dernier chiffre 1)' },
  { phone: '0197234569', result: 'pending', label: 'En attente (dernier chiffre 9)' },
]
