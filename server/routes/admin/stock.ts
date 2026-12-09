import { Hono } from 'hono'
import type { Types } from 'mongoose'
import { z } from 'zod'
import { withTransaction } from '../../db'
import type { AppEnv } from '../../lib/auth'
import { badRequest, body, conflict, notFound, ok, parse } from '../../lib/http'
import { escapeRegex, objectId, slug } from '../../lib/validate'
import { logActivity } from '../../models/ActivityLog'
import { InventoryMovement } from '../../models/InventoryMovement'
import { Product } from '../../models/Product'
import { landedUnitCost, Purchase, purchaseTotal, Supplier } from '../../models/Purchase'
import { changeStock } from '../../services/inventory'

export const adminStock = new Hono<AppEnv>()

/* ------------------------------------------------------------------ */
/* Inventory                                                           */
/* ------------------------------------------------------------------ */

const TYPE_LABEL = { purchase_received: 'Received', sale: 'Sold', return: 'Returned', cancellation_restock: 'Returned', damaged: 'Damaged', adjustment: 'Adjustment' } as const

adminStock.get('/inventory/movements', async (c) => {
  const q = parse(z.object({ limit: z.coerce.number().int().min(1).max(2000).default(500) }), c.req.query())
  const moves = await InventoryMovement.find().sort({ createdAt: -1, _id: -1 }).limit(q.limit).populate<{ product: { slug: string; name: string } | null }>('product', 'slug name').populate<{ user: { name: string } | null }>('user', 'name').lean()
  return ok(c, {
    moves: moves.map((m) => ({
      id: String(m._id), date: m.createdAt, product: m.product?.slug ?? '', productName: m.product?.name ?? '(deleted product)', sku: m.sku,
      type: TYPE_LABEL[m.type], rawType: m.type, qty: m.change, before: m.before, after: m.after,
      ref: m.ref?.label || m.reason || '', note: m.reason && m.ref?.label ? m.reason : undefined, by: m.user?.name ?? (m.ref?.kind === 'order' ? 'System' : 'System'),
    })),
  })
})

/** Manual stock changes from the Inventory screen. Every one writes a ledger entry. */
adminStock.post('/inventory/adjust', async (c) => {
  const input = await body(c, z.object({
    product: slug,
    variant: objectId.optional(),
    kind: z.enum(['received', 'damaged', 'returned', 'count']),
    /** Units added/removed; for "count", the quantity counted. */
    qty: z.number().int().min(0).max(100_000),
    reason: z.string().trim().max(200).default(''),
  }))
  const admin = c.get('user')!
  const p = await Product.findOne({ slug: input.product })
  if (!p) throw notFound('Product not found.')
  const v = input.variant ? p.variants.id(input.variant) : p.variants.length === 1 ? p.variants[0] : null
  if (!v) throw badRequest('Choose which option to adjust.', { variant: 'Choose an option.' })
  const change = input.kind === 'count' ? input.qty - v.stock : input.kind === 'damaged' ? -input.qty : input.qty
  if (change === 0) throw badRequest(input.kind === 'count' ? `The count matches what’s recorded (${v.stock}). Nothing to change.` : 'Enter a quantity of 1 or more.')
  if ((input.kind === 'received' || input.kind === 'returned') && !input.reason) throw badRequest('Add a reference so this can be traced (PO or order number).', { reason: 'Required.' })
  const type = input.kind === 'received' ? 'purchase_received' : input.kind === 'damaged' ? 'damaged' : input.kind === 'returned' ? 'return' : 'adjustment'
  const res = await changeStock({ product: p._id, variant: v._id, change, type, reason: input.reason || (input.kind === 'count' ? 'Stock count' : 'Damaged in storage'), ref: { kind: 'manual', label: input.reason || undefined }, user: admin._id })
  await logActivity('stock', `${p.name}${v.name !== 'Default' ? ` (${v.name})` : ''}: ${change > 0 ? '+' : ''}${change} (${input.kind})`, admin.name, p.slug)
  return ok(c, { stock: res.stock, moveId: String(res.move._id) })
})

/* ------------------------------------------------------------------ */
/* Suppliers                                                           */
/* ------------------------------------------------------------------ */

const SupplierInput = z.object({
  name: z.string().trim().min(2, 'Enter the supplier’s business name.').max(120),
  contact: z.string().trim().max(80).default(''),
  phone: z.string().trim().refine((v) => v.replace(/\D/g, '').length >= 9, 'Add a full phone number.'),
  email: z.union([z.literal(''), z.string().trim().toLowerCase().email('Enter a valid email, or leave it empty.')]).default(''),
  address: z.string().trim().max(300).default(''),
  notes: z.string().trim().max(1000).default(''),
  status: z.enum(['Active', 'Inactive']).default('Active'),
})

const adminSupplier = (s: { _id: Types.ObjectId; name: string; contact?: string | null; phone: string; email?: string | null; address?: string | null; notes?: string | null; status: string }) => ({
  id: String(s._id), name: s.name, contact: s.contact ?? '', phone: s.phone, email: s.email ?? '', address: s.address ?? '', notes: s.notes ?? '', status: s.status as 'Active' | 'Inactive', historic: 0,
})

adminStock.get('/suppliers', async (c) => ok(c, { suppliers: (await Supplier.find().sort({ name: 1 }).lean()).map(adminSupplier) }))

adminStock.post('/suppliers', async (c) => {
  const input = await body(c, SupplierInput)
  if (await Supplier.exists({ name: new RegExp(`^${escapeRegex(input.name)}$`, 'i') })) throw badRequest('This supplier already exists.', { name: 'This supplier already exists.' })
  const s = await Supplier.create(input)
  await logActivity('supplier', `Supplier added: ${s.name}`, c.get('user')!.name)
  return ok(c, { supplier: adminSupplier(s.toObject()) }, 201)
})

adminStock.put('/suppliers/:id', async (c) => {
  const id = parse(objectId, c.req.param('id'))
  const input = await body(c, SupplierInput)
  if (await Supplier.exists({ _id: { $ne: id }, name: new RegExp(`^${escapeRegex(input.name)}$`, 'i') })) throw badRequest('This supplier already exists.', { name: 'This supplier already exists.' })
  const s = await Supplier.findByIdAndUpdate(id, input, { returnDocument: 'after' }).lean()
  if (!s) throw notFound('Supplier not found.')
  return ok(c, { supplier: adminSupplier(s) })
})

/* ------------------------------------------------------------------ */
/* Purchases                                                           */
/* ------------------------------------------------------------------ */

type PurchaseLean = {
  _id: Types.ObjectId; number: string; supplier: Types.ObjectId; date: Date; ref?: string | null; notes?: string | null; shipping?: number | null; other?: number | null
  status: string; receivedAt?: Date | null; items: { product: Types.ObjectId; variant: Types.ObjectId; sku: string; name: string; variantName?: string | null; qty: number; unitCost: number }[]
}
const fmt = (d?: Date | null) => (d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : undefined)

async function adminPurchases(list: PurchaseLean[]) {
  const ids = [...new Set(list.flatMap((p) => p.items.map((i) => String(i.product))))]
  const slugs = new Map((await Product.find({ _id: { $in: ids } }).select('slug').lean()).map((p) => [String(p._id), p.slug]))
  return list.map((p) => ({
    id: p.number, supplier: String(p.supplier), date: fmt(p.date)!, ref: p.ref || undefined, notes: p.notes || undefined,
    items: p.items.map((i) => ({ product: slugs.get(String(i.product)) ?? '', variant: i.variantName || undefined, variantId: String(i.variant), sku: i.sku, name: i.name, qty: i.qty, cost: i.unitCost })),
    shipping: p.shipping ?? 0, other: p.other ?? 0, status: p.status as 'Ordered' | 'Received' | 'Cancelled', received: fmt(p.receivedAt),
  }))
}

adminStock.get('/purchases', async (c) => {
  const list = (await Purchase.find().sort({ date: -1, createdAt: -1 }).limit(1000).lean()) as unknown as PurchaseLean[]
  return ok(c, { purchases: await adminPurchases(list) })
})

const PurchaseInput = z.object({
  supplier: objectId,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter the purchase date.'),
  ref: z.string().trim().max(60).optional(),
  notes: z.string().trim().max(1000).optional(),
  items: z.array(z.object({ product: slug, variant: objectId.optional(), qty: z.number().int().min(1, 'Quantity must be 1 or more.').max(100_000), cost: z.number().min(0.01, 'Enter the unit cost.').max(10_000_000) })).min(1, 'Add at least one product.').max(100),
  shipping: z.number().min(0).max(10_000_000).default(0),
  other: z.number().min(0).max(10_000_000).default(0),
  receive: z.boolean().default(false),
})

async function nextPurchaseNumber() {
  const last = await Purchase.findOne().sort({ createdAt: -1 }).select('number').lean()
  const all = await Purchase.find({ number: /^PO-\d+$/ }).select('number').lean()
  const max = Math.max(0, ...all.map((p) => Number(p.number.slice(3)) || 0), Number(last?.number?.slice(3)) || 0)
  return `PO-${String(max + 1).padStart(4, '0')}`
}

/**
 * Marks an ordered purchase as received and adds its stock: once only (the status flip is
 * conditional on "Ordered"), with ledger entries, and updates each product's cost price
 * to the latest landed cost (unit cost plus a share of shipping and other costs).
 */
async function receive(number: string, admin: { _id: Types.ObjectId; name: string }) {
  return withTransaction(async (session) => {
    const po = await Purchase.findOneAndUpdate({ number, status: 'Ordered' }, { $set: { status: 'Received', receivedAt: new Date(), receivedBy: admin.name } }, { returnDocument: 'after', session })
    if (!po) throw conflict('This purchase has already been received or cancelled.', 'ALREADY_RECEIVED')
    for (const line of po.items) {
      await changeStock({ product: line.product, variant: line.variant, change: line.qty, type: 'purchase_received', reason: `${line.qty} × ${line.name}`, ref: { kind: 'purchase', id: po._id, label: po.number }, user: admin._id, session })
      await Product.updateOne({ _id: line.product }, { $set: { costPrice: landedUnitCost(po, line) } }, { session })
    }
    await logActivity('purchase', `${po.number} received: ${po.items.reduce((t, l) => t + l.qty, 0)} units added`, admin.name, po.number, session)
    return po
  })
}

adminStock.post('/purchases', async (c) => {
  const input = await body(c, PurchaseInput)
  const admin = c.get('user')!
  const supplier = await Supplier.findById(input.supplier).lean()
  if (!supplier) throw badRequest('Choose a supplier.', { supplier: 'Choose a supplier.' })
  if (supplier.status !== 'Active') throw badRequest('This supplier is inactive. Activate them first.')
  if (new Date(`${input.date}T00:00:00`) > new Date()) throw badRequest('The purchase date can’t be in the future.', { date: 'Can’t be in the future.' })

  const items = []
  for (const it of input.items) {
    const p = await Product.findOne({ slug: it.product }).lean()
    if (!p) throw badRequest(`Product “${it.product}” not found.`)
    const variants = p.variants as { _id: Types.ObjectId; name: string; sku: string }[]
    const v = it.variant ? variants.find((x) => String(x._id) === it.variant) : variants.length === 1 ? variants[0] : null
    if (!v) throw badRequest(`Choose which option of ${p.name} you bought.`)
    items.push({ product: p._id, variant: v._id, sku: v.sku, name: p.name, variantName: v.name === 'Default' ? '' : v.name, qty: it.qty, unitCost: Math.round(it.cost) })
  }
  let number = await nextPurchaseNumber()
  let po
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      po = await Purchase.create({ number, supplier: supplier._id, date: new Date(`${input.date}T00:00:00`), ref: input.ref, notes: input.notes, items, shipping: input.shipping, other: input.other })
      break
    } catch (e) {
      if ((e as { code?: number }).code !== 11000) throw e
      number = `PO-${String(Number(number.slice(3)) + 1).padStart(4, '0')}`
    }
  }
  if (!po) throw conflict('Couldn’t number this purchase. Please try again.')
  await logActivity('purchase', `${po.number} recorded (${supplier.name}, Rs. ${purchaseTotal(po).toLocaleString('en-LK')})`, admin.name, po.number)
  if (input.receive) await receive(po.number, admin)
  const fresh = (await Purchase.findById(po._id).lean()) as unknown as PurchaseLean
  return ok(c, { purchase: (await adminPurchases([fresh]))[0] }, 201)
})

adminStock.post('/purchases/:number/receive', async (c) => {
  const number = parse(z.string().regex(/^PO-\d{4,6}$/), c.req.param('number'))
  if (!(await Purchase.exists({ number }))) throw notFound('Purchase not found.')
  const po = await receive(number, c.get('user')!)
  return ok(c, { purchase: (await adminPurchases([po.toObject() as unknown as PurchaseLean]))[0] })
})

adminStock.post('/purchases/:number/cancel', async (c) => {
  const number = parse(z.string().regex(/^PO-\d{4,6}$/), c.req.param('number'))
  const po = await Purchase.findOneAndUpdate({ number, status: 'Ordered' }, { $set: { status: 'Cancelled' } }, { returnDocument: 'after' }).lean()
  if (!po) throw conflict('Only open (not yet received) purchases can be cancelled.', 'NOT_CANCELLABLE')
  await logActivity('purchase', `${number} cancelled`, c.get('user')!.name, number)
  return ok(c, { purchase: (await adminPurchases([po as unknown as PurchaseLean]))[0] })
})
