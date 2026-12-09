import { Hono } from 'hono'
import { z } from 'zod'
import { appUrl, isProd } from '../env'
import { type AppEnv, checkPassword, dummyCheck, endSession, hashPassword, hashToken, newResetToken, requireUser, startSession } from '../lib/auth'
import { ApiError, badRequest, body, ok, unauthorized } from '../lib/http'
import { rateLimit } from '../lib/security'
import { mobile, name, normalizeMobile, optionalEmail, password } from '../lib/validate'
import { User } from '../models/User'
import { mergeGuestCart } from '../services/cart'

export const auth = new Hono<AppEnv>()

const RegisterSchema = z.object({ name, phone: mobile, email: optionalEmail, password })
const LoginSchema = z.object({ identifier: z.string().trim().min(1, 'Enter your mobile number or email.').max(254), password: z.string().min(1, 'Enter your password.').max(128) })
const ForgotSchema = z.object({ identifier: z.string().trim().min(1).max(254) })
const ResetSchema = z.object({ token: z.string().regex(/^[a-f\d]{64}$/, 'This reset link is invalid.'), password })
const ChangeSchema = z.object({ current: z.string().min(1).max(128), password })

/** Finds an account by email or Sri Lankan mobile number. */
function byIdentifier(identifier: string) {
  const phone = normalizeMobile(identifier)
  if (phone) return { phone }
  return { email: identifier.trim().toLowerCase() }
}

const loginKey = async (c: { req: { raw: Request } }) => {
  try { return String(((await c.req.raw.clone().json()) as { identifier?: string }).identifier ?? '').toLowerCase().slice(0, 100) } catch { return '' }
}

auth.post('/register', rateLimit('register', 5, 3600), async (c) => {
  const input = await body(c, RegisterSchema)
  const clash = await User.findOne({ $or: [{ phone: input.phone }, ...(input.email ? [{ email: input.email }] : [])] }).lean()
  if (clash) {
    const fields: Record<string, string> = {}
    if (clash.phone === input.phone) fields.phone = 'An account already uses this mobile number. Try signing in.'
    if (input.email && clash.email === input.email) fields.email = 'An account already uses this email. Try signing in.'
    throw new ApiError(409, 'ACCOUNT_EXISTS', 'You already have an account. Please sign in.', fields)
  }
  const user = await User.create({ name: input.name, phone: input.phone, email: input.email, passwordHash: await hashPassword(input.password), role: 'customer' })
  await startSession(c, user)
  await mergeGuestCart(c, user._id)
  return ok(c, { user: user.toJSON() }, 201)
})

auth.post('/login', rateLimit('login-ip', 30, 900), rateLimit('login-account', 8, 900, loginKey), async (c) => {
  const input = await body(c, LoginSchema)
  const user = await User.findOne(byIdentifier(input.identifier)).select('+passwordHash +tokenVersion')
  const valid = user ? await checkPassword(input.password, user.passwordHash) : await dummyCheck(input.password)
  // Same message whether the account exists or not.
  if (!user || !valid) throw unauthorized('That mobile number/email and password don’t match.')
  if (user.status !== 'active') throw new ApiError(403, 'ACCOUNT_DISABLED', 'This account is disabled. Please contact us.')
  user.lastLoginAt = new Date()
  await user.save()
  await startSession(c, user)
  await mergeGuestCart(c, user._id)
  return ok(c, { user: user.toJSON() })
})

auth.post('/logout', async (c) => {
  endSession(c)
  return ok(c, { signedOut: true })
})

auth.get('/me', (c) => ok(c, { user: c.get('user')?.toJSON() ?? null }))

auth.post('/forgot-password', rateLimit('forgot', 5, 3600), async (c) => {
  const input = await body(c, ForgotSchema)
  const user = await User.findOne(byIdentifier(input.identifier))
  let devResetUrl: string | undefined
  if (user && user.status === 'active') {
    const t = newResetToken()
    await User.updateOne({ _id: user._id }, { resetTokenHash: t.hash, resetExpires: t.expires })
    const url = `${appUrl()}/reset-password?token=${t.token}`
    // No email/SMS provider is configured yet. In development the link is logged and returned
    // so the flow can be tested; in production it must be sent by email or SMS instead.
    if (!isProd()) { console.info(`[liyonsa] Password reset link for ${user.email ?? user.phone}: ${url}`); devResetUrl = url }
  }
  return ok(c, { message: 'If an account matches, we’ve sent a link to reset the password.', ...(devResetUrl ? { devResetUrl } : {}) })
})

auth.post('/reset-password', rateLimit('reset', 10, 3600), async (c) => {
  const input = await body(c, ResetSchema)
  const user = await User.findOne({ resetTokenHash: hashToken(input.token), resetExpires: { $gt: new Date() } }).select('+tokenVersion')
  if (!user) throw badRequest('This reset link has expired or was already used. Please request a new one.')
  user.passwordHash = await hashPassword(input.password)
  user.set({ resetTokenHash: undefined, resetExpires: undefined })
  user.tokenVersion = (user.tokenVersion ?? 0) + 1
  await user.save()
  await startSession(c, user)
  await mergeGuestCart(c, user._id)
  return ok(c, { user: user.toJSON() })
})

auth.post('/change-password', requireUser, rateLimit('change-pw', 10, 3600), async (c) => {
  const input = await body(c, ChangeSchema)
  const user = await User.findById(c.get('user')!._id).select('+passwordHash +tokenVersion')
  if (!user || !(await checkPassword(input.current, user.passwordHash))) throw badRequest('Your current password is incorrect.', { current: 'Incorrect password.' })
  if (input.current === input.password) throw badRequest('Choose a password you haven’t used here before.', { password: 'Must be different from your current password.' })
  user.passwordHash = await hashPassword(input.password)
  user.tokenVersion = (user.tokenVersion ?? 0) + 1
  await user.save()
  await startSession(c, user)
  return ok(c, { changed: true })
})
