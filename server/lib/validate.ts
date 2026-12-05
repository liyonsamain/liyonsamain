import { z } from 'zod'

/**
 * Normalises a Sri Lankan mobile number to 10 digits ("0771234567").
 * Accepts "077 123 4567", "+94 77 123 4567", "94771234567". Returns null if invalid.
 */
export function normalizeMobile(input: string): string | null {
  let d = input.replace(/\D/g, '')
  if (d.startsWith('94') && d.length === 11) d = `0${d.slice(2)}`
  if (d.length === 9 && d.startsWith('7')) d = `0${d}`
  return /^07\d{8}$/.test(d) ? d : null
}

export const mobile = z.string().trim().transform((v, ctx) => {
  const n = normalizeMobile(v)
  if (!n) { ctx.addIssue({ code: 'custom', message: 'Enter a valid Sri Lankan mobile number, e.g. 077 123 4567.' }); return z.NEVER }
  return n
})

export const email = z.string().trim().toLowerCase().max(254).email('Enter a valid email address.')
export const optionalEmail = z.union([z.literal(''), email]).optional().transform((v) => v || undefined)

/** Account passwords: 8–128 characters with at least one letter and one number. */
export const password = z.string()
  .min(8, 'Use at least 8 characters.')
  .max(128, 'Use 128 characters or fewer.')
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Use letters and numbers.')

export const name = z.string().trim().min(2, 'Enter your full name.').max(80)

export const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and dashes.').max(80)
export const toSlug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 80)

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id.')

/** Escapes user text for use inside a MongoDB $regex. */
export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
