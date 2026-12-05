import { describe, expect, it } from 'vitest'
import { hashPassword } from '../server/lib/auth'
import { User } from '../server/models/User'
import { Client, phone } from './helpers'

const PW = 'Lovely2025'

async function registered(extra: Record<string, unknown> = {}) {
  const c = new Client()
  const p = phone()
  const res = await c.post('/api/auth/register', { name: 'Sanduni Perera', phone: p, password: PW, ...extra })
  return { c, p, res }
}

describe('health', () => {
  it('reports the database and transaction support', async () => {
    const res = await new Client().get<{ status: string; transactions: boolean }>('/api/health')
    expect(res.status).toBe(200)
    expect(res.body.data).toMatchObject({ status: 'ok', transactions: true })
  })

  it('returns a consistent 404 for unknown endpoints', async () => {
    const res = await new Client().get('/api/nope')
    expect(res.status).toBe(404)
    expect(res.body).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } })
  })
})

describe('registration', () => {
  it('creates a customer, signs them in with an HttpOnly cookie, and never returns the password hash', async () => {
    const { c, res, p } = await registered({ email: 'Sanduni.P@Gmail.com' })
    expect(res.status).toBe(201)
    const cookie = res.headers.getSetCookie().join(';')
    expect(cookie).toMatch(/ly_session=/)
    expect(cookie).toMatch(/HttpOnly/i)
    expect(cookie).toMatch(/SameSite=Lax/i)
    const me = await c.get<{ user: Record<string, unknown> }>('/api/auth/me')
    expect(me.body.data.user).toMatchObject({ name: 'Sanduni Perera', phone: p, email: 'sanduni.p@gmail.com', role: 'customer' })
    expect(me.body.data.user).not.toHaveProperty('passwordHash')
    expect(me.body.data.user).not.toHaveProperty('tokenVersion')
    const stored = await User.findOne({ phone: p }).select('+passwordHash').lean()
    expect(stored!.passwordHash).toMatch(/^\$2[aby]\$12\$/)
  })

  it('normalises mobile numbers written different ways', async () => {
    const c = new Client()
    const res = await c.post<{ user: { phone: string } }>('/api/auth/register', { name: 'Hiruni', phone: '+94 71 555 0199', password: PW })
    expect(res.body.data.user.phone).toBe('0715550199')
  })

  it('rejects invalid input with field messages', async () => {
    const res = await new Client().post('/api/auth/register', { name: 'A', phone: '12345', email: 'not-an-email', password: 'short' })
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION')
    expect(Object.keys(res.body.error.fields!)).toEqual(expect.arrayContaining(['name', 'phone', 'email', 'password']))
  })

  it('ignores attempts to self-assign the admin role (mass assignment)', async () => {
    const { res } = await registered({ role: 'admin', status: 'active', tokenVersion: 99 })
    expect(res.status).toBe(201)
    expect((res.body.data as { user: { role: string } }).user.role).toBe('customer')
  })

  it('refuses a second account with the same mobile number', async () => {
    const { p } = await registered()
    const res = await new Client().post('/api/auth/register', { name: 'Someone Else', phone: p, password: PW })
    expect(res.status).toBe(409)
    expect(res.body.error.fields).toHaveProperty('phone')
  })
})

describe('login', () => {
  it('signs in with mobile (any format) or email', async () => {
    const { p } = await registered({ email: 'login.test@gmail.com' })
    const viaPhone = await new Client().post('/api/auth/login', { identifier: `+94${p.slice(1)}`, password: PW })
    expect(viaPhone.status).toBe(200)
    const viaEmail = await new Client().post('/api/auth/login', { identifier: 'LOGIN.TEST@gmail.com', password: PW })
    expect(viaEmail.status).toBe(200)
  })

  it('gives the same answer for a wrong password and an unknown account', async () => {
    const { p } = await registered()
    const wrong = await new Client().post('/api/auth/login', { identifier: p, password: 'Wrong12345' })
    const unknown = await new Client().post('/api/auth/login', { identifier: '0789999999', password: 'Wrong12345' })
    expect(wrong.status).toBe(401)
    expect(unknown.status).toBe(401)
    expect(wrong.body.error.message).toBe(unknown.body.error.message)
  })

  it('rate-limits repeated attempts on one account', async () => {
    const { p } = await registered()
    const c = new Client()
    const statuses: number[] = []
    for (let i = 0; i < 10; i++) statuses.push((await c.post('/api/auth/login', { identifier: p, password: 'Wrong12345' })).status)
    expect(statuses.slice(0, 8).every((s) => s === 401)).toBe(true)
    expect(statuses.slice(8)).toEqual([429, 429])
  })

  it('logs out by clearing the cookie', async () => {
    const { c } = await registered()
    await c.post('/api/auth/logout')
    const me = await c.get<{ user: unknown }>('/api/auth/me')
    expect(me.body.data.user).toBeNull()
  })

  it('ignores a forged session token', async () => {
    const c = new Client()
    c.cookies.set('ly_session', 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4Iiwicm9sZSI6ImFkbWluIn0.forged')
    const me = await c.get<{ user: unknown }>('/api/auth/me')
    expect(me.body.data.user).toBeNull()
    expect((await c.get('/api/admin/session')).status).toBe(401)
  })
})

describe('admin access', () => {
  it('blocks guests (401) and customers (403), allows admins', async () => {
    expect((await new Client().get('/api/admin/session')).status).toBe(401)
    const { c } = await registered()
    expect((await c.get('/api/admin/session')).status).toBe(403)

    await User.create({ name: 'Owner', email: 'owner@liyonsa.test', role: 'admin', passwordHash: await hashPassword(PW) })
    const a = new Client()
    await a.post('/api/auth/login', { identifier: 'owner@liyonsa.test', password: PW })
    expect((await a.get('/api/admin/session')).status).toBe(200)
  })

  it('takes away admin access as soon as the role is removed in the database', async () => {
    await User.create({ name: 'Ex Admin', email: 'ex@liyonsa.test', role: 'admin', passwordHash: await hashPassword(PW) })
    const a = new Client()
    await a.post('/api/auth/login', { identifier: 'ex@liyonsa.test', password: PW })
    await User.updateOne({ email: 'ex@liyonsa.test' }, { role: 'customer' })
    expect((await a.get('/api/admin/session')).status).toBe(403)
  })
})

describe('password reset and change', () => {
  it('resets with a one-time link and signs out other sessions', async () => {
    const { c: oldSession, p } = await registered()
    const forgot = await new Client().post<{ devResetUrl: string }>('/api/auth/forgot-password', { identifier: p })
    expect(forgot.status).toBe(200)
    const token = new URL(forgot.body.data.devResetUrl).searchParams.get('token')!

    const reset = await new Client().post('/api/auth/reset-password', { token, password: 'NewLovely2025' })
    expect(reset.status).toBe(200)
    expect((await oldSession.get<{ user: unknown }>('/api/auth/me')).body.data.user).toBeNull()

    const reuse = await new Client().post('/api/auth/reset-password', { token, password: 'Another2025x' })
    expect(reuse.status).toBe(400)
    expect((await new Client().post('/api/auth/login', { identifier: p, password: 'NewLovely2025' })).status).toBe(200)
  })

  it('answers the same way for unknown accounts (no account discovery)', async () => {
    const res = await new Client().post<Record<string, unknown>>('/api/auth/forgot-password', { identifier: '0781234000' })
    expect(res.status).toBe(200)
    expect(res.body.data).not.toHaveProperty('devResetUrl')
  })

  it('changes the password only with the correct current password', async () => {
    const { c } = await registered()
    expect((await c.post('/api/auth/change-password', { current: 'Wrong1234', password: 'Fresh2025ok' })).status).toBe(400)
    expect((await c.post('/api/auth/change-password', { current: PW, password: 'Fresh2025ok' })).status).toBe(200)
    expect((await c.get<{ user: unknown }>('/api/auth/me')).body.data.user).not.toBeNull()
  })
})

describe('request protection', () => {
  it('blocks writes from another website', async () => {
    const res = await new Client().post('/api/auth/login', { identifier: 'x@y.com', password: 'x' }, { origin: 'https://evil.example', host: 'liyonsa.lk' })
    expect(res.status).toBe(403)
  })

  it('accepts writes from this site', async () => {
    const { p } = await registered()
    const res = await new Client().post('/api/auth/login', { identifier: p, password: PW }, { origin: 'https://liyonsa.lk', host: 'liyonsa.lk' })
    expect(res.status).toBe(200)
  })

  it('rejects form-encoded writes (no cross-site form posts)', async () => {
    const res = await new Client().call('POST', '/api/auth/login', 'identifier=a&password=b', { 'content-type': 'application/x-www-form-urlencoded' })
    expect(res.status).toBe(415)
  })
})
