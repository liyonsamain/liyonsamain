import { Hono } from 'hono'
import { z } from 'zod'
import { type AppEnv, hashToken } from '../lib/auth'
import { badRequest, body, conflict, forbidden, notFound, ok, parse } from '../lib/http'
import { rateLimit } from '../lib/security'
import { mobile, name, normalizeMobile, optionalEmail } from '../lib/validate'
import { Order } from '../models/Order'
import { getSettings } from '../models/Settings'
import { User } from '../models/User'
import { cartOwner } from '../services/cart'
import { cancelOrder, CUSTOMER_CANCELLABLE, customerCanCancel, placeOrder, publicOrder } from '../services/orders'

export const orders = new Hono<AppEnv>()

const DISTRICTS = ['Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota', 'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale', 'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya'] as const
export { DISTRICTS }

const CheckoutSchema = z.object({
  customer: z.object({ name, phone: mobile, email: optionalEmail }),
  address: z.object({
    line: z.string().trim().min(5, 'Enter your house number and street.').max(200),
    city: z.string().trim().min(2, 'Enter your city or town.').max(60),
    district: z.enum(DISTRICTS, { message: 'Choose your district.' }),
    notes: z.string().trim().max(300).optional(),
  }),
  payment: z.enum(['cod', 'online']),
  /** Save this address to the account (signed-in customers). */
  saveAddress: z.boolean().optional(),
})

/** Public store settings the checkout needs (delivery charges, payment options). */
orders.get('/store', async (c) => {
  const s = await getSettings()
  c.header('Cache-Control', 'public, max-age=60')
  return ok(c, {
    delivery: { fee: s.delivery.fee, freeOver: s.delivery.freeOver, estimate: s.delivery.estimate },
    payments: { cod: s.payments.cod, codMax: s.payments.codMax, online: s.payments.online },
    orders: { guestCheckout: s.orders.guestCheckout, cancelWindowHours: s.orders.cancelWindowHours },
    districts: DISTRICTS,
  })
})

/**
 * Places an order from the server-side bag. Send a unique `Idempotency-Key` header
 * per checkout attempt; retries with the same key return the same order.
 */
orders.post('/checkout', rateLimit('checkout', 10, 600), async (c) => {
  const key = c.req.header('idempotency-key') ?? ''
  if (!/^[A-Za-z0-9-]{16,64}$/.test(key)) throw badRequest('Missing or invalid Idempotency-Key header.')
  const input = await body(c, CheckoutSchema)
  const owner = cartOwner(c, false)
  if (!owner) throw conflict('Your bag is empty.', 'CART_EMPTY')
  const user = c.get('user')
  const { order, accessToken, replay } = await placeOrder(owner, { ...input, idempotencyKey: key })

  if (user && input.saveAddress !== false && !replay) {
    const has = user.addresses.some((a) => a.line === input.address.line && a.city === input.address.city)
    if (!has) {
      await User.updateOne({ _id: user._id }, { $push: { addresses: { label: user.addresses.length ? 'Other' : 'Home', name: input.customer.name, phone: input.customer.phone, line: input.address.line, city: input.address.city, district: input.address.district, isDefault: user.addresses.length === 0 } } })
    }
  }
  return ok(c, { order: await publicOrder(order), accessToken, replay }, replay ? 200 : 201)
})

/** Finds an order the caller may see: their own (signed in) or with the guest access token. */
async function ownOrder(c: { get: (k: 'user') => { _id: unknown } | null; req: { query: (k: string) => string | undefined; header: (k: string) => string | undefined } }, number: string) {
  const o = await Order.findOne({ number }).select('+accessTokenHash')
  if (!o) throw notFound('We couldn’t find that order.')
  const user = c.get('user')
  const token = c.req.header('x-order-token') ?? c.req.query('token')
  const mine = (user && o.user && String(o.user) === String(user._id)) || (token && /^[a-f\d]{48}$/.test(token) && o.accessTokenHash === hashToken(token))
  if (!mine) throw notFound('We couldn’t find that order.')
  return o
}

const OrderNo = z.string().regex(/^LY-\d{5,7}$/, 'Order numbers look like LY-10001.')

orders.get('/orders/:number', async (c) => {
  const o = await ownOrder(c, parse(OrderNo, c.req.param('number')))
  return ok(c, { order: await publicOrder(o) })
})

/** Guest tracking: order number + the mobile number used at checkout. */
orders.post('/orders/track', rateLimit('track', 20, 3600), async (c) => {
  const input = await body(c, z.object({ number: z.string().trim().toUpperCase().pipe(OrderNo), phone: z.string().trim().max(20) }))
  const o = await Order.findOne({ number: input.number })
  if (!o || o.customer?.phone !== normalizeMobile(input.phone)) throw notFound('We couldn’t find an order with that number and mobile number.')
  return ok(c, { order: await publicOrder(o) })
})

orders.post('/orders/:number/cancel', rateLimit('cancel', 10, 3600), async (c) => {
  const o = await ownOrder(c, parse(OrderNo, c.req.param('number')))
  if (!(await customerCanCancel(o))) throw forbidden('This order can’t be cancelled online any more. Please contact us and we’ll help.')
  const cancelled = await cancelOrder(o._id, 'customer', CUSTOMER_CANCELLABLE, 'Cancelled by customer')
  return ok(c, { order: await publicOrder(cancelled) })
})
