import { Hono } from 'hono'
import { type AppEnv, requireAdmin } from '../lib/auth'
import { badRequest, ok } from '../lib/http'
import { rateLimit } from '../lib/security'
import { MAX_IMAGE_BYTES, saveImage } from '../services/storage'
import { adminCatalog } from './admin/catalog'
import { adminOrders } from './admin/orders'
import { adminPeople } from './admin/people'
import { adminStock } from './admin/stock'

/** Admin API. Every route below requires a signed-in administrator (checked against the database). */
export const admin = new Hono<AppEnv>()

admin.use('*', requireAdmin)

/** Lets the admin app confirm the session belongs to an administrator. */
admin.get('/session', (c) => ok(c, { user: c.get('user')!.toJSON() }))

/** Image upload (multipart field "file"). Type is checked from the file's bytes, not its name. */
admin.post('/uploads', rateLimit('upload', 60, 600), async (c) => {
  const len = Number(c.req.header('content-length') ?? 0)
  if (len > MAX_IMAGE_BYTES + 64 * 1024) throw badRequest(`Images must be ${MAX_IMAGE_BYTES / 1024 / 1024} MB or smaller.`)
  const form = await c.req.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File)) throw badRequest('Choose an image to upload.')
  return ok(c, await saveImage(file), 201)
})

admin.route('/', adminCatalog)
admin.route('/', adminOrders)
admin.route('/', adminStock)
admin.route('/', adminPeople)
