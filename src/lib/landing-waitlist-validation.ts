import { parsePhoneNumberFromString } from 'libphonenumber-js'
import { z } from 'zod'

const emailSchema = z.string().trim().min(1).max(254).email()

export type LandingContactKind = 'email' | 'whatsapp'

export interface ValidatedLandingContact {
  normalized: string
  kind: LandingContactKind
}

export type LandingContactValidationResult =
  | { success: true; data: ValidatedLandingContact }
  | { success: false; reason: 'required' | 'invalid' }

/**
 * Validates and normalizes a landing waitlist contact (email or international WhatsApp number).
 * Shared between client and server so rules stay identical.
 */
export function validateLandingContact(
  rawValue: string,
): LandingContactValidationResult {
  const trimmed = rawValue.trim()
  if (!trimmed) {
    return { success: false, reason: 'required' }
  }

  if (trimmed.includes('@')) {
    const emailResult = emailSchema.safeParse(trimmed)
    if (!emailResult.success) {
      return { success: false, reason: 'invalid' }
    }
    return {
      success: true,
      data: {
        normalized: emailResult.data.toLowerCase(),
        kind: 'email',
      },
    }
  }

  if (!trimmed.startsWith('+')) {
    return { success: false, reason: 'invalid' }
  }

  const compact = trimmed.replace(/[\s().-]/g, '')
  if (!/^\+[1-9]\d{6,14}$/.test(compact)) {
    return { success: false, reason: 'invalid' }
  }

  const parsed = parsePhoneNumberFromString(compact)
  if (!parsed || !parsed.isValid()) {
    return { success: false, reason: 'invalid' }
  }

  return {
    success: true,
    data: {
      normalized: parsed.number,
      kind: 'whatsapp',
    },
  }
}

export const landingWaitlistInputSchema = z.object({
  contact: z.string().trim().min(1).max(254),
  website: z.string().trim().max(2_048).optional(),
})
