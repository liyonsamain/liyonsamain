import { Hono } from 'hono'
import { type AppEnv, requireAdmin } from '../lib/auth'
import { ok } from '../lib/http'

/** Admin API. Every route below requires a signed-in administrator (checked against the database). */
export const admin = new Hono<AppEnv>()

admin.use('*', requireAdmin)

/** Lets the admin app confirm the session belongs to an administrator. */
admin.get('/session', (c) => ok(c, { user: c.get('user')!.toJSON() }))
