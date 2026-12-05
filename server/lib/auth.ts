import bcrypt from 'bcryptjs'
import { createHash, randomBytes } from 'node:crypto'
import type { Context, MiddlewareHandler } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { sign, verify } from 'hono/jwt'
import { isProd, jwtSecret } from '../env'
import { User, type UserDoc } from '../models/User'
import { forbidden, unauthorized } from './http'

export const SESSION_COOKIE = 'ly_session'
const SESSION_DAYS = 7
const BCRYPT_ROUNDS = 12

export type AppEnv = { Variables: { user: UserDoc | null } }

export const hashPassword = (pw: string) => bcrypt.hash(pw, BCRYPT_ROUNDS)
export const checkPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash)

/** A hash to compare against when the account doesn't exist, so response time doesn't reveal which accounts exist. */
let dummyHash: Promise<string> | undefined
export const dummyCheck = (pw: string) => (dummyHash ??= bcrypt.hash('not-a-real-password', BCRYPT_ROUNDS)).then((h) => bcrypt.compare(pw, h))

export async function startSession(c: Context, user: UserDoc) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400
  // Only the id and token version go in the token. Role is always re-read from the database.
  const token = await sign({ sub: String(user._id), v: user.tokenVersion ?? 0, exp }, jwtSecret(), 'HS256')
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProd(),
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  })
}

export function endSession(c: Context) {
  deleteCookie(c, SESSION_COOKIE, { path: '/', secure: isProd() })
}

/** Loads the signed-in user (if any) from the session cookie. Never trusts anything but the signature. */
export const loadUser: MiddlewareHandler<AppEnv> = async (c, next) => {
  c.set('user', null)
  const token = getCookie(c, SESSION_COOKIE)
  if (token) {
    try {
      const payload = await verify(token, jwtSecret(), 'HS256') as { sub?: string; v?: number }
      if (payload.sub && /^[a-f\d]{24}$/i.test(payload.sub)) {
        const user = await User.findById(payload.sub).select('+tokenVersion')
        if (user && user.status === 'active' && (user.tokenVersion ?? 0) === payload.v) c.set('user', user)
        else endSession(c)
      }
    } catch {
      endSession(c)
    }
  }
  await next()
}

export const requireUser: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (!c.get('user')) throw unauthorized()
  await next()
}

export const requireAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  const u = c.get('user')
  if (!u) throw unauthorized('Please sign in as an administrator.')
  if (u.role !== 'admin') throw forbidden()
  await next()
}

/** Password-reset tokens: the raw token goes in the emailed link; only its hash is stored. */
export function newResetToken() {
  const token = randomBytes(32).toString('hex')
  return { token, hash: hashToken(token), expires: new Date(Date.now() + 30 * 60 * 1000) }
}
export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex')
