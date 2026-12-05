import { randomBytes } from 'node:crypto'

/**
 * Server configuration. Read lazily so tests and the dev server can set
 * process.env before the first request.
 */
export const isProd = () => process.env.NODE_ENV === 'production'

let devSecret: string | undefined

/** JWT signing secret. Required in production; a random per-process secret in development. */
export function jwtSecret(): string {
  const s = process.env.JWT_SECRET
  if (s && s.length >= 32) return s
  if (isProd()) throw new Error('JWT_SECRET must be set to at least 32 characters in production.')
  if (!devSecret) {
    devSecret = randomBytes(32).toString('hex')
    console.warn('[liyonsa] JWT_SECRET not set: using a temporary development secret (sessions reset on restart).')
  }
  return devSecret
}

/** Public site URL, used in password-reset links. */
export const appUrl = () => (process.env.APP_URL ?? 'http://localhost:5173').replace(/\/$/, '')
