import { randomBytes } from 'node:crypto'
import type { ClientSession, Types } from 'mongoose'
import { withTransaction } from '../db'
import { hashToken } from '../lib/auth'
import { ApiError, badRequest, conflict } from '../lib/http'
import { Cart } from '../models/Cart'
import { Coupon } from '../models/Coupon'
import { InventoryMovement } from '../models/InventoryMovement'
import { Counter, Order, type OrderStatus } from '../models/Order'
import { Product } from '../models/Product'
import { getSettings } from '../models/Settings'
import { priceCart, type PricedLine } from './pricing'

/* ------------------------------------------------------------------ */
/* Stock                                                               */
/* ------------------------------------------------------------------ */

type MoveRef = { kind: 'order' | 'purchase' | 'manual'; id?: Types.ObjectId; label?: string }

/**
 * Removes stock for one variant only if enough is left (a single atomic, conditional update),
 * and writes the matching ledger entry. Returns false if there wasn't enough stock.
 */
export async function takeStock(line: { product: Types.ObjectId; variant: Types.ObjectId; sku: string; qty: number }, ref: MoveRef, session?: ClientSession, user?: Types.ObjectId) {
  const after = await Product.findOneAndUpdate(
    { _id: line.product, variants: { $elemMatch: { _id: line.variant, stock: { $gte: line.qty } } } },
    { $inc: { 'variants.$.stock': -line.qty } },
    { returnDocument: 'after', session, projection: { variants: 1 } },
  ).lean()
  if (!after) return false
  const v = after.variants.find((x) => String((x as { _id: Types.ObjectId })._id) === String(line.variant))!
  await InventoryMovement.create([{ product: line.product, variant: line.variant, sku: line.sku, type: 'sale', before: v.stock + line.qty, change: -line.qty, after: v.stock, reason: 'Order placed', ref, user }], { session })
  return true
}

/** Puts stock back for one variant and writes the ledger entry. */
export async function returnStock(line: { product: Types.ObjectId; variant: Types.ObjectId; sku: string; qty: number }, type: 'cancellation_restock' | 'return', ref: MoveRef, session?: ClientSession, user?: Types.ObjectId) {
  const after = await Product.findOneAndUpdate(
    { _id: line.product, 'variants._id': line.variant },
    { $inc: { 'variants.$.stock': line.qty } },
    { returnDocument: 'after', session, projection: { variants: 1 } },
  ).lean()
  if (!after) return // Product deleted since: nothing to restock.
  const v = after.variants.find((x) => String((x as { _id: Types.ObjectId })._id) === String(line.variant))!
  await InventoryMovement.create([{ product: line.product, variant: line.variant, sku: line.sku, type, before: v.stock - line.qty, change: line.qty, after: v.stock, reason: type === 'return' ? 'Order returned' : 'Order cancelled', ref, user }], { session })
}

/* ------------------------------------------------------------------ */
/* Checkout                                                            */
/* ------------------------------------------------------------------ */

export type CheckoutInput = {
  customer: { name: string; phone: string; email?: string }
  address: { line: string; city: string; district: string; notes?: string }
  payment: 'cod' | 'online'
  idempotencyKey: string
}

async function nextOrderNumber(session?: ClientSession) {
  const c = await Counter.findOneAndUpdate({ _id: 'order' }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after', session }).lean()
  return `LY-${10000 + c!.seq}`
}

export class CheckoutProblem extends ApiError {
  constructor(code: string, message: string, public issues?: { key: string; name: string; issue: string; available: number }[]) {
    super(409, code, message)
  }
}

/**
 * Places an order from the shopper's server-side cart.
 * Everything (stock, coupon use, order, cart clearing) commits together or not at all.
 */
export async function placeOrder(owner: { user: Types.ObjectId } | { guest: string }, input: CheckoutInput) {
  // A retry of the same checkout returns the order already placed.
  const existing = await Order.findOne({ idempotencyKey: input.idempotencyKey })
  if (existing) return { order: existing, accessToken: null as string | null, replay: true }

  const settings = await getSettings()
  const user = 'user' in owner ? owner.user : undefined
  if (!user && !settings.orders.guestCheckout) throw new ApiError(401, 'SIGN_IN_REQUIRED', 'Please sign in to place your order.')
  if (input.payment === 'cod' && !settings.payments.cod) throw badRequest('Cash on Delivery isn’t available right now.')
  if (input.payment === 'online' && !settings.payments.online) throw badRequest('Online payment isn’t available yet. Please choose Cash on Delivery.')

  const accessToken = randomBytes(24).toString('hex')
  try {
    const order = await withTransaction(async (session) => {
      const cart = await Cart.findOne(owner).session(session ?? null)
      if (!cart || cart.items.length === 0) throw conflict('Your bag is empty.', 'CART_EMPTY')

      const quote = await priceCart(cart.items, cart.coupon ?? null, { user, phone: input.customer.phone }, session)
      const problems = quote.lines.filter((l) => l.issue).map((l) => ({ key: l.key, name: l.name, issue: l.issue!, available: l.available }))
      if (problems.length) throw new CheckoutProblem('CART_CHANGED', 'Some items in your bag are no longer available in that quantity. Please review your bag.', problems)
      if (cart.coupon && quote.couponError) throw new CheckoutProblem('COUPON_INVALID', quote.couponError)
      if (input.payment === 'cod' && settings.payments.codMax && quote.total > settings.payments.codMax) {
        throw badRequest(`Cash on Delivery is available for orders up to Rs. ${settings.payments.codMax.toLocaleString('en-LK')}.`)
      }

      const number = await nextOrderNumber(session)
      const [created] = await Order.create([{
        number, user, customer: input.customer, address: { notes: '', ...input.address },
        items: quote.lines.map((l: PricedLine) => ({ product: l.product, variant: l.variant, slug: l.slug, sku: l.sku, name: l.name, variantName: l.variantName, image: l.image, unitPrice: l.unitPrice, unitCost: l.unitCost, qty: l.qty, lineTotal: l.lineTotal })),
        subtotal: quote.subtotal, discount: quote.discount, deliveryFee: quote.delivery, total: quote.total,
        coupon: quote.coupon ? { code: quote.coupon.code, type: quote.coupon.type, value: quote.coupon.value } : undefined,
        payment: { method: input.payment, status: 'Pending' },
        status: 'Pending', statusHistory: [{ status: 'Pending', by: 'customer', note: 'Order placed' }],
        idempotencyKey: input.idempotencyKey, accessTokenHash: hashToken(accessToken),
      }], { session })

      // Take stock line by line. With a transaction, a failure rolls everything back.
      // Without one, `undo` puts back what was already taken and removes the order.
      const taken: PricedLine[] = []
      const undo = async () => {
        if (session) return
        for (const t of taken) await returnStock(t, 'cancellation_restock', { kind: 'order', id: created._id, label: `${number} (not placed)` })
        await created.deleteOne()
      }
      for (const l of quote.lines) {
        if (await takeStock(l, { kind: 'order', id: created._id, label: number }, session)) { taken.push(l); continue }
        await undo()
        throw new CheckoutProblem('OUT_OF_STOCK', `Sorry, ${l.name}${l.variantName ? ` (${l.variantName})` : ''} just sold out. Please review your bag.`, [{ key: l.key, name: l.name, issue: 'insufficient_stock', available: 0 }])
      }

      if (quote.coupon) {
        const used = await Coupon.updateOne(
          { code: quote.coupon.code, $or: [{ usageLimit: 0 }, { $expr: { $lt: ['$used', '$usageLimit'] } }] },
          { $inc: { used: 1 } }, { session },
        )
        if (used.modifiedCount === 0) {
          await undo()
          throw new CheckoutProblem('COUPON_INVALID', 'Sorry, this code has just been fully used.')
        }
      }

      cart.set({ items: [], coupon: null })
      await cart.save({ session })
      return created
    })
    return { order, accessToken, replay: false }
  } catch (e) {
    // Two identical submissions raced and the other one won (this attempt then failed with a
    // duplicate key, a write conflict, or an empty bag): return the order that was placed.
    const won = await Order.findOne({ idempotencyKey: input.idempotencyKey })
    if (won) return { order: won, accessToken: null, replay: true }
    throw e
  }
}

/* ------------------------------------------------------------------ */
/* Status changes                                                      */
/* ------------------------------------------------------------------ */

export const CUSTOMER_CANCELLABLE: OrderStatus[] = ['Pending', 'Confirmed']

/**
 * Cancels an order and puts its stock back exactly once (the `stockRestored` flag is
 * flipped in the same conditional update that changes the status).
 */
export async function cancelOrder(orderId: Types.ObjectId, by: string, allowedFrom: OrderStatus[], note?: string) {
  return withTransaction(async (session) => {
    const order = await Order.findOneAndUpdate(
      { _id: orderId, status: { $in: allowedFrom }, stockRestored: false },
      { $set: { status: 'Cancelled', stockRestored: true }, $push: { statusHistory: { status: 'Cancelled', by, note, at: new Date() } } },
      { returnDocument: 'after', session },
    )
    if (!order) throw conflict('This order can no longer be cancelled.', 'NOT_CANCELLABLE')
    for (const it of order.items) await returnStock(it, 'cancellation_restock', { kind: 'order', id: order._id, label: order.number }, session)
    if (order.coupon?.code) await Coupon.updateOne({ code: order.coupon.code, used: { $gt: 0 } }, { $inc: { used: -1 } }, { session })
    if (order.payment?.status === 'Paid') order.payment.status = 'Refunded'
    await order.save({ session })
    return order
  })
}

/** Whether a customer may still cancel: early status and within the store's window. */
export async function customerCanCancel(order: { status: string; createdAt?: Date | null }) {
  if (!CUSTOMER_CANCELLABLE.includes(order.status as OrderStatus)) return false
  const { orders } = await getSettings()
  if (!orders.cancelWindowHours) return false
  return Date.now() - new Date(order.createdAt ?? 0).getTime() <= orders.cancelWindowHours * 3600_000
}

/* ------------------------------------------------------------------ */
/* What customers see                                                  */
/* ------------------------------------------------------------------ */

const PAYMENT_LABEL = { cod: 'Cash on Delivery', online: 'Online Payment' } as const

type OrderDocLike = {
  number: string; status: string; createdAt?: Date | null; customer: { name: string; phone: string; email?: string | null }
  address: { line: string; city: string; district: string; notes?: string | null }
  items: { slug: string; name: string; variantName?: string | null; image?: string | null; unitPrice: number; qty: number; lineTotal: number }[]
  subtotal: number; discount: number; deliveryFee: number; total: number; coupon?: { code?: string | null } | null
  payment: { method: 'cod' | 'online'; status: string }; statusHistory: { status?: string | null; at?: Date | null }[]; tracking?: { courier?: string | null; number?: string | null } | null
}

/** The customer-safe view of an order (no costs, internal notes or tokens). */
export async function publicOrder(doc: object) {
  const o = doc as OrderDocLike
  return {
    number: o.number,
    status: o.status,
    createdAt: o.createdAt,
    customer: { name: o.customer.name, phone: o.customer.phone, email: o.customer.email ?? undefined },
    address: { line: o.address.line, city: o.address.city, district: o.address.district, notes: o.address.notes || undefined },
    items: o.items.map((i) => ({ productId: i.slug, name: i.name, variant: i.variantName || undefined, image: i.image ?? '', unitPrice: i.unitPrice, qty: i.qty, lineTotal: i.lineTotal })),
    subtotal: o.subtotal, discount: o.discount, delivery: o.deliveryFee, total: o.total,
    coupon: o.coupon?.code ?? undefined,
    payment: { method: o.payment.method, label: PAYMENT_LABEL[o.payment.method], status: o.payment.status },
    history: o.statusHistory.map((h) => ({ status: h.status!, at: h.at })),
    tracking: o.tracking?.number ? { courier: o.tracking.courier ?? '', number: o.tracking.number } : undefined,
    canCancel: await customerCanCancel(o),
  }
}
export type PublicOrder = Awaited<ReturnType<typeof publicOrder>>
