import type { Context, MiddlewareHandler } from 'hono'
import { RateLimit } from '../models/RateLimit'
import { ApiError } from './http'

export function clientIp(c: Context): string {
  const fwd = c.req.header('x-forwarded-for')?.split(',')[0]?.trim()
  return fwd || c.req.header('x-real-ip') || 'local'
}

/**
 * Fixed-window rate limit stored in MongoDB, so it holds across serverless instances.
 * `key` lets a route limit per account as well as per IP.
 */
export function rateLimit(name: string, max: number, windowSec: number, key?: (c: Context) => Promise<string | undefined> | string | undefined): MiddlewareHandler {
  return async (c, next) => {
    const extra = key ? await key(c) : ''
    const window = Math.floor(Date.now() / 1000 / windowSec)
    const id = `${name}:${clientIp(c)}:${extra ?? ''}:${window}`
    const doc = await RateLimit.findOneAndUpdate(
      { key: id },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * windowSec * 1000) } },
      { upsert: true, returnDocument: 'after' },
    )
    if (doc.count > max) {
      const retry = (window + 1) * windowSec - Math.floor(Date.now() / 1000)
      c.header('Retry-After', String(retry))
      throw new ApiError(429, 'RATE_LIMITED', 'Too many attempts. Please wait a few minutes and try again.')
    }
    await next()
  }
}

/**
 * Cross-site request protection for cookie-authenticated APIs:
 * state-changing requests must be JSON (or multipart uploads), and if the browser
 * sends an Origin header it must match this site.
 */
export const sameOriginWrites: MiddlewareHandler = async (c, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
    const type = c.req.header('content-type') ?? ''
    const hasBody = c.req.header('content-length') !== '0' && c.req.method !== 'DELETE'
    if (hasBody && !type.startsWith('application/json') && !type.startsWith('multipart/form-data')) {
      throw new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send JSON.')
    }
    const origin = c.req.header('origin')
    if (origin) {
      const host = c.req.header('x-forwarded-host') ?? c.req.header('host')
      let originHost = ''
      try { originHost = new URL(origin).host } catch { /* invalid origin */ }
      if (!host || originHost !== host) throw new ApiError(403, 'BAD_ORIGIN', 'Request blocked.')
    }
  }
  await next()
}

/** Basic security headers for API responses. */
export const securityHeaders: MiddlewareHandler = async (c, next) => {
  await next()
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin')
  c.header('Cache-Control', c.res.headers.get('Cache-Control') ?? 'no-store')
}
