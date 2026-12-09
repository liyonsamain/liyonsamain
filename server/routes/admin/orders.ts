import { Hono } from 'hono'
import { z } from 'zod'
import { withTransaction } from '../../db'
import type { AppEnv } from '../../lib/auth'
import { body, conflict, notFound, ok, parse } from '../../lib/http'
import { logActivity } from '../../models/ActivityLog'
import { Order, ORDER_STATUSES, PAYMENT_STATUSES, type OrderRecord, type OrderStatus } from '../../models/Order'
import { cancelOrder, returnStock } from '../../services/orders'

export const adminOrders = new Hono<AppEnv>()

const OrderNo = z.string().regex(/^LY-\d{5,7}$/, 'Order numbers look like LY-10001.')

/**
 * Allowed status changes. Orders move forward one or more steps; they can be cancelled
 * until dispatched (stock goes back), and returned after dispatch (stock goes back once).
 */
const FLOW: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Packed', 'Dispatched', 'Delivered']
export function canMove(from: OrderStatus, to: OrderStatus) {
  if (from === to) return false
  if (from === 'Cancelled' || from === 'Returned') return false
  if (to === 'Cancelled') return FLOW.indexOf(from) < FLOW.indexOf('Dispatched')
  if (to === 'Returned') return from === 'Dispatched' || from === 'Delivered'
  return FLOW.indexOf(to) > FLOW.indexOf(from)
}

type OrderLean = Awaited<ReturnType<typeof loadOrder>>

/** Admin view of an order: includes cost of goods, internal notes and full history. */
function adminOrder(o: NonNullable<OrderLean>) {
  const cost = o.items.reduce((t, i) => t + i.unitCost * i.qty, 0)
  return {
    id: o.number, number: o.number, status: o.status, createdAt: o.createdAt, updatedAt: o.updatedAt,
    customer: o.customer.name, phone: o.customer.phone, email: o.customer.email ?? '', userId: o.user ? String(o.user) : null,
    address: o.address, city: o.address.city,
    items: o.items.map((i) => ({ productId: i.slug, name: i.name, variant: i.variantName || undefined, sku: i.sku, image: i.image, unitPrice: i.unitPrice, unitCost: i.unitCost, qty: i.qty, lineTotal: i.lineTotal })),
    subtotal: o.subtotal, discount: o.discount, coupon: o.coupon?.code ?? null, deliveryFee: o.deliveryFee, total: o.total, cost, grossProfit: o.subtotal - o.discount - cost,
    method: o.payment.method === 'cod' ? 'COD' : 'Online', pay: o.payment.status,
    history: o.statusHistory.map((h) => ({ status: h.status, at: h.at, by: h.by, note: h.note ?? '' })),
    notes: o.internalNotes.map((n) => ({ text: n.text, by: n.by, at: n.at })),
    tracking: o.tracking?.number ? { courier: o.tracking.courier ?? '', number: o.tracking.number } : null,
    stockRestored: o.stockRestored,
  }
}

const loadOrder = (number: string) => Order.findOne({ number }).lean<OrderRecord>()

adminOrders.get('/orders', async (c) => {
  const q = parse(z.object({ limit: z.coerce.number().int().min(1).max(2000).default(500) }), c.req.query())
  const docs = await Order.find().sort({ createdAt: -1 }).limit(q.limit).lean<OrderRecord[]>()
  return ok(c, { orders: docs.map(adminOrder), total: await Order.estimatedDocumentCount() })
})

adminOrders.get('/orders/:number', async (c) => {
  const o = await loadOrder(parse(OrderNo, c.req.param('number')))
  if (!o) throw notFound('Order not found.')
  return ok(c, { order: adminOrder(o) })
})

adminOrders.post('/orders/:number/status', async (c) => {
  const number = parse(OrderNo, c.req.param('number'))
  const input = await body(c, z.object({ status: z.enum(ORDER_STATUSES), note: z.string().trim().max(300).optional() }))
  const admin = c.get('user')!
  const current = await Order.findOne({ number }).select('status').lean()
  if (!current) throw notFound('Order not found.')
  if (!canMove(current.status as OrderStatus, input.status)) throw conflict(`An order that is ${current.status} can’t be changed to ${input.status}.`, 'INVALID_STATUS')

  if (input.status === 'Cancelled') {
    await cancelOrder((await Order.findOne({ number }).select('_id').lean())!._id, admin.name, FLOW.slice(0, FLOW.indexOf('Dispatched')), input.note ?? 'Cancelled by store')
  } else if (input.status === 'Returned') {
    await withTransaction(async (session) => {
      // Flipping stockRestored in the same conditional update guarantees stock comes back once.
      const o = await Order.findOneAndUpdate(
        { number, status: { $in: ['Dispatched', 'Delivered'] }, stockRestored: false },
        { $set: { status: 'Returned', stockRestored: true }, $push: { statusHistory: { status: 'Returned', by: admin.name, note: input.note, at: new Date() } } },
        { returnDocument: 'after', session },
      )
      if (!o) throw conflict('This order can no longer be marked as returned.', 'INVALID_STATUS')
      for (const it of o.items) await returnStock(it, 'return', { kind: 'order', id: o._id, label: o.number }, session, admin._id)
    })
  } else {
    // Conditional on the status we checked, so two admins can't apply conflicting changes.
    const res = await Order.updateOne({ number, status: current.status }, { $set: { status: input.status }, $push: { statusHistory: { status: input.status, by: admin.name, note: input.note, at: new Date() } } })
    if (!res.modifiedCount) throw conflict('This order was just changed by someone else. Refresh and try again.', 'STALE')
    // Cash on delivery is collected when the parcel is delivered.
    if (input.status === 'Delivered') await Order.updateOne({ number, 'payment.method': 'cod', 'payment.status': 'Pending' }, { $set: { 'payment.status': 'Paid' } })
  }
  await logActivity('order', `${number} marked as ${input.status}`, admin.name, number)
  return ok(c, { order: adminOrder((await loadOrder(number))!) })
})

adminOrders.post('/orders/:number/notes', async (c) => {
  const number = parse(OrderNo, c.req.param('number'))
  const { text } = await body(c, z.object({ text: z.string().trim().min(1, 'Write a note.').max(1000) }))
  const o = await Order.findOneAndUpdate({ number }, { $push: { internalNotes: { text, by: c.get('user')!.name, at: new Date() } } }, { returnDocument: 'after' }).lean<OrderRecord>()
  if (!o) throw notFound('Order not found.')
  return ok(c, { order: adminOrder(o) })
})

adminOrders.post('/orders/:number/payment', async (c) => {
  const number = parse(OrderNo, c.req.param('number'))
  const { status, note } = await body(c, z.object({ status: z.enum(PAYMENT_STATUSES), note: z.string().trim().max(300).optional() }))
  const admin = c.get('user')!
  const o = await Order.findOneAndUpdate({ number }, { $set: { 'payment.status': status }, $push: { internalNotes: { text: `Payment marked ${status}${note ? `: ${note}` : ''}`, by: admin.name, at: new Date() } } }, { returnDocument: 'after' }).lean<OrderRecord>()
  if (!o) throw notFound('Order not found.')
  await logActivity('order', `${number} payment: ${status}`, admin.name, number)
  return ok(c, { order: adminOrder(o) })
})

adminOrders.post('/orders/:number/tracking', async (c) => {
  const number = parse(OrderNo, c.req.param('number'))
  const t = await body(c, z.object({ courier: z.string().trim().max(60).default(''), number: z.string().trim().min(3, 'Enter the tracking number.').max(60) }))
  const o = await Order.findOneAndUpdate({ number }, { $set: { tracking: t } }, { returnDocument: 'after' }).lean<OrderRecord>()
  if (!o) throw notFound('Order not found.')
  return ok(c, { order: adminOrder(o) })
})
