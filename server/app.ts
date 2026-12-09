import { Hono } from 'hono'
import { connectDb, supportsTransactions } from './db'
import { type AppEnv, loadUser } from './lib/auth'
import { notFound, ok, toErrorResponse } from './lib/http'
import { sameOriginWrites, securityHeaders } from './lib/security'
import { admin } from './routes/admin'
import { auth } from './routes/auth'
import { account } from './routes/account'
import { cart } from './routes/cart'
import { catalog } from './routes/catalog'
import { orders } from './routes/orders'
import { seo } from './routes/seo'
import { seedDatabase } from './seed'
import { readImage } from './services/storage'
import './models/ActivityLog'
import './models/Purchase'
// Models are imported so their indexes are registered before the first connection.
import './models/User'
import './models/Category'
import './models/Product'
import './models/InventoryMovement'
import './models/RateLimit'
import './models/Cart'
import './models/Order'
import './models/Coupon'
import './models/Settings'

let seeded: Promise<unknown> | undefined

export const app = new Hono<AppEnv>().basePath('/api')

app.use('*', securityHeaders)
app.use('*', async (_c, next) => {
  await connectDb()
  // The throwaway development database is seeded with the starter catalogue on first use.
  if (process.env.LIYONSA_MEMORY_DB && !process.env.VITEST) {
    seeded ??= seedDatabase({ adminEmail: process.env.ADMIN_EMAIL, adminPassword: process.env.ADMIN_PASSWORD, log: console.info })
    await seeded
  }
  await next()
})
app.use('*', sameOriginWrites)
app.use('*', loadUser)

app.get('/health', async (c) => ok(c, { status: 'ok', database: 'connected', transactions: await supportsTransactions(), inMemory: Boolean(process.env.LIYONSA_MEMORY_DB) }))
app.route('/auth', auth)
app.route('/admin', admin)
app.route('/', catalog)
app.route('/', seo)
app.route('/cart', cart)
app.route('/account', account)
app.route('/', orders)

/** Uploaded images (development storage). Cached for a year: file names are unique. */
app.get('/uploads/:name', async (c) => {
  const img = await readImage(c.req.param('name'))
  if (!img) throw notFound('Image not found.')
  c.header('Content-Type', img.mime)
  c.header('Cache-Control', 'public, max-age=31536000, immutable')
  return c.body(new Uint8Array(img.buf))
})

app.notFound(() => { throw notFound('No such API endpoint.') })
app.onError((err, c) => toErrorResponse(err, c))
