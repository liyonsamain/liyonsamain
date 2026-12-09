import type { ClientSession, Types } from 'mongoose'
import { conflict, notFound } from '../lib/http'
import { InventoryMovement, MOVEMENT_TYPES } from '../models/InventoryMovement'
import { Product } from '../models/Product'

export type MovementType = (typeof MOVEMENT_TYPES)[number]

/**
 * Changes one variant's stock and records the movement in the ledger, as one step.
 * Removals only succeed if enough stock is left (atomic conditional update), so stock
 * can never go negative, even with several admins or shoppers at once.
 */
export async function changeStock(opts: {
  product: Types.ObjectId
  variant: Types.ObjectId
  change: number
  type: MovementType
  reason?: string
  ref: { kind: 'order' | 'purchase' | 'manual'; id?: Types.ObjectId; label?: string }
  user?: Types.ObjectId
  session?: ClientSession
}) {
  if (!Number.isInteger(opts.change) || opts.change === 0) throw conflict('The quantity must be a whole number other than 0.')
  const filter = opts.change < 0
    ? { _id: opts.product, variants: { $elemMatch: { _id: opts.variant, stock: { $gte: -opts.change } } } }
    : { _id: opts.product, 'variants._id': opts.variant }
  const after = await Product.findOneAndUpdate(filter, { $inc: { 'variants.$.stock': opts.change } }, { returnDocument: 'after', session: opts.session, projection: { variants: 1, name: 1 } }).lean()
  if (!after) {
    const exists = await Product.exists({ _id: opts.product, 'variants._id': opts.variant }).session(opts.session ?? null)
    if (!exists) throw notFound('That product option no longer exists.')
    throw conflict('Not enough stock for that change.', 'INSUFFICIENT_STOCK')
  }
  const v = after.variants.find((x) => String((x as { _id: Types.ObjectId })._id) === String(opts.variant))!
  const [move] = await InventoryMovement.create([{
    product: opts.product, variant: opts.variant, sku: v.sku, type: opts.type,
    before: v.stock - opts.change, change: opts.change, after: v.stock,
    reason: opts.reason ?? '', ref: opts.ref, user: opts.user,
  }], { session: opts.session })
  return { stock: v.stock, move }
}

/** Per-product totals by movement type, for the stock levels table. */
export async function stockTotalsByProduct() {
  const rows = await InventoryMovement.aggregate<{ _id: { product: Types.ObjectId; type: MovementType }; qty: number }>([
    { $group: { _id: { product: '$product', type: '$type' }, qty: { $sum: '$change' } } },
  ])
  const out = new Map<string, { received: number; sold: number; damaged: number; returned: number; adjusted: number }>()
  for (const r of rows) {
    const key = String(r._id.product)
    const t = out.get(key) ?? { received: 0, sold: 0, damaged: 0, returned: 0, adjusted: 0 }
    if (r._id.type === 'purchase_received') t.received += r.qty
    else if (r._id.type === 'sale') t.sold -= r.qty
    else if (r._id.type === 'damaged') t.damaged -= r.qty
    else if (r._id.type === 'return' || r._id.type === 'cancellation_restock') t.returned += r.qty
    else t.adjusted += r.qty
    out.set(key, t)
  }
  return out
}
