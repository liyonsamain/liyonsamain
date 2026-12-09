import { Hono } from 'hono'
import type { Types } from 'mongoose'
import { z } from 'zod'
import { withTransaction } from '../../db'
import type { AppEnv } from '../../lib/auth'
import { badRequest, body, conflict, notFound, ok, parse } from '../../lib/http'
import { objectId, slug, toSlug } from '../../lib/validate'
import { logActivity } from '../../models/ActivityLog'
import { Category } from '../../models/Category'
import { InventoryMovement } from '../../models/InventoryMovement'
import { Order } from '../../models/Order'
import { Product } from '../../models/Product'
import { Purchase } from '../../models/Purchase'
import { changeStock, stockTotalsByProduct } from '../../services/inventory'

export const adminCatalog = new Hono<AppEnv>()

type VariantLean = { _id: Types.ObjectId; name: string; sku: string; stock: number; active?: boolean }
type ProductLean = {
  _id: Types.ObjectId; name: string; slug: string; sku: string; category: Types.ObjectId; type?: string; shortDescription?: string; description?: string
  images?: { url: string; alt?: string }[]; costPrice: number; price: number; originalPrice?: number | null; variants: VariantLean[]; status: string
  featured?: boolean; isNewArrival?: boolean; bestSeller?: boolean; badge?: string | null; lowStockThreshold?: number; rating?: { avg?: number; count?: number }
  seoTitle?: string; seoDescription?: string; createdAt?: Date; updatedAt?: Date
}

/** Admin view of a product: everything, including cost price and drafts. */
export function adminProduct(p: ProductLean, catSlug: string, totals?: { received: number; sold: number; damaged: number; returned: number; adjusted: number }) {
  const variants = p.variants.map((v) => ({ id: String(v._id), name: v.name, sku: v.sku, stock: v.stock, active: v.active !== false }))
  const stock = variants.filter((v) => v.active).reduce((t, v) => t + v.stock, 0)
  return {
    _id: String(p._id), id: p.slug, name: p.name, sku: p.sku, collection: catSlug, type: p.type ?? 'Accessories',
    price: p.price, original: p.originalPrice && p.originalPrice > p.price ? p.originalPrice : undefined, cost: p.costPrice,
    status: p.status, featured: !!p.featured, isNew: !!p.isNewArrival, bestSeller: !!p.bestSeller, badge: p.badge ?? undefined,
    image: p.images?.[0]?.url ?? '', gallery: (p.images ?? []).map((i) => i.url), images: p.images ?? [],
    stock, variants, colours: variants.length > 1 || variants[0]?.name !== 'Default' ? variants.map((v) => v.name) : undefined,
    lowStockThreshold: p.lowStockThreshold ?? 10, blurb: p.shortDescription ?? '', description: p.description ?? '',
    seoTitle: p.seoTitle ?? '', seoDescription: p.seoDescription ?? '',
    rating: p.rating?.avg ?? 0, reviews: p.rating?.count ?? 0,
    totals: totals ?? { received: 0, sold: 0, damaged: 0, returned: 0, adjusted: 0 },
    createdAt: p.createdAt, updatedAt: p.updatedAt,
  }
}

async function slugMap() {
  const cats = await Category.find().select('slug').lean()
  return new Map(cats.map((c) => [String(c._id), c.slug]))
}

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

adminCatalog.get('/products', async (c) => {
  const [docs, cats, totals] = await Promise.all([Product.find().sort({ createdAt: 1, _id: 1 }).lean(), slugMap(), stockTotalsByProduct()])
  return ok(c, { products: docs.map((p) => adminProduct(p as never, cats.get(String(p.category)) ?? '', totals.get(String(p._id)))) })
})

adminCatalog.get('/products/:slug', async (c) => {
  const p = await Product.findOne({ slug: parse(slug, c.req.param('slug')) }).lean()
  if (!p) throw notFound('Product not found.')
  const totals = (await stockTotalsByProduct()).get(String(p._id))
  return ok(c, { product: adminProduct(p as never, (await slugMap()).get(String(p.category)) ?? '', totals) })
})

const sku = z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9-]{1,39}$/, 'Use letters, numbers and dashes (e.g. HC-0101).')
const money = z.number().int('Use whole rupees.').min(0).max(10_000_000)
const ProductInput = z.object({
  name: z.string().trim().min(2, 'Enter the product name.').max(120),
  slug: slug.optional(),
  sku,
  category: slug,
  type: z.enum(['Accessories', 'Stationery', 'Jewellery', 'Gifts', 'Everyday Essentials']).default('Accessories'),
  shortDescription: z.string().trim().max(300).default(''),
  description: z.string().trim().max(5000).default(''),
  images: z.array(z.object({ url: z.string().trim().max(500).regex(/^(https:\/\/|\/api\/uploads\/)/, 'Images must be uploaded or https links.'), alt: z.string().trim().max(140).default('') })).max(12).default([]),
  costPrice: money,
  price: money.refine((n) => n > 0, 'Enter the selling price.'),
  originalPrice: money.nullish(),
  variants: z.array(z.object({
    id: objectId.optional(),
    name: z.string().trim().min(1, 'Name each option.').max(40),
    sku,
    /** Desired stock. A change from the current stock is logged as an adjustment. */
    stock: z.number().int().min(0).max(100_000),
    active: z.boolean().default(true),
  })).min(1, 'Add at least one option (use “Default” if there are none).').max(30),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  featured: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  bestSeller: z.boolean().default(false),
  lowStockThreshold: z.number().int().min(0).max(10_000).default(10),
  seoTitle: z.string().trim().max(70).optional(),
  seoDescription: z.string().trim().max(160).optional(),
}).superRefine((p, ctx) => {
  if (p.originalPrice && p.originalPrice <= p.price) ctx.addIssue({ code: 'custom', path: ['originalPrice'], message: 'The original price must be higher than the selling price, or leave it empty.' })
  const names = p.variants.map((v) => v.name.toLowerCase())
  if (new Set(names).size !== names.length) ctx.addIssue({ code: 'custom', path: ['variants'], message: 'Option names must be different.' })
  const skus = p.variants.map((v) => v.sku)
  if (new Set(skus).size !== skus.length) ctx.addIssue({ code: 'custom', path: ['variants'], message: 'Each option needs its own SKU.' })
})

async function categoryId(s: string) {
  const cat = await Category.findOne({ slug: s }).select('_id').lean()
  if (!cat) throw badRequest('Choose a category.', { category: 'Choose a category.' })
  return cat._id
}

adminCatalog.post('/products', async (c) => {
  const input = await body(c, ProductInput)
  const user = c.get('user')!
  const cat = await categoryId(input.category)
  const productSlug = input.slug ?? toSlug(input.name)
  if (!productSlug) throw badRequest('Enter a product name.', { name: 'Enter a product name.' })
  if (await Product.exists({ slug: productSlug })) throw badRequest('Another product already uses this web address.', { slug: 'Already used by another product. Change the name or address.' })

  const created = await withTransaction(async (session) => {
    const [doc] = await Product.create([{
      ...input, slug: productSlug, category: cat, originalPrice: input.originalPrice ?? undefined,
      variants: input.variants.map((v) => ({ name: v.name, sku: v.sku, stock: 0, active: v.active })),
    }], { session })
    for (const [i, v] of input.variants.entries()) {
      if (v.stock > 0) await changeStock({ product: doc._id, variant: doc.variants[i]._id, change: v.stock, type: 'adjustment', reason: 'Opening stock', ref: { kind: 'manual', label: 'New product' }, user: user._id, session })
    }
    await logActivity('product', `Product added: ${doc.name}`, user.name, doc.slug, session)
    return doc
  })
  const fresh = await Product.findById(created._id).lean()
  return ok(c, { product: adminProduct(fresh as never, input.category) }, 201)
})

adminCatalog.put('/products/:slug', async (c) => {
  const current = await Product.findOne({ slug: parse(slug, c.req.param('slug')) })
  if (!current) throw notFound('Product not found.')
  const input = await body(c, ProductInput)
  const user = c.get('user')!
  const cat = await categoryId(input.category)
  const newSlug = input.slug ?? current.slug
  if (newSlug !== current.slug && await Product.exists({ slug: newSlug })) throw badRequest('Another product already uses this web address.', { slug: 'Already used by another product.' })

  await withTransaction(async (session) => {
    const doc = (await Product.findById(current._id).session(session ?? null))!
    // Remove options that were taken out, logging their remaining stock as an adjustment first.
    const keep = new Set(input.variants.filter((v) => v.id).map((v) => v.id))
    for (const v of [...doc.variants]) {
      if (keep.has(String(v._id))) continue
      if (v.stock > 0) await changeStock({ product: doc._id, variant: v._id, change: -v.stock, type: 'adjustment', reason: `Option “${v.name}” removed`, ref: { kind: 'manual', label: 'Product edit' }, user: user._id, session })
      await Product.updateOne({ _id: doc._id }, { $pull: { variants: { _id: v._id } } }, { session })
    }
    const fresh = (await Product.findById(doc._id).session(session ?? null))!
    // Options are updated one by one below (to keep their ids and log stock changes).
    const { variants: _options, ...fields } = input
    fresh.set({ ...fields, slug: newSlug, category: cat, originalPrice: input.originalPrice ?? undefined })
    const stockChanges: { id: Types.ObjectId; change: number; name: string }[] = []
    for (const v of input.variants) {
      const existing = v.id ? fresh.variants.id(v.id) : null
      if (existing) {
        existing.set({ name: v.name, sku: v.sku, active: v.active })
        if (v.stock !== existing.stock) stockChanges.push({ id: existing._id, change: v.stock - existing.stock, name: v.name })
      } else {
        fresh.variants.push({ name: v.name, sku: v.sku, stock: 0, active: v.active })
        const added = fresh.variants[fresh.variants.length - 1]
        if (v.stock > 0) stockChanges.push({ id: added._id, change: v.stock, name: v.name })
      }
    }
    await fresh.save({ session })
    for (const s of stockChanges) await changeStock({ product: fresh._id, variant: s.id, change: s.change, type: 'adjustment', reason: `Stock set in product editor${s.name !== 'Default' ? ` (${s.name})` : ''}`, ref: { kind: 'manual', label: 'Product edit' }, user: user._id, session })
    await logActivity('product', `Product updated: ${fresh.name}`, user.name, fresh.slug, session)
  })
  const saved = await Product.findById(current._id).lean()
  return ok(c, { product: adminProduct(saved as never, input.category, (await stockTotalsByProduct()).get(String(current._id))) })
})

adminCatalog.post('/products/:slug/status', async (c) => {
  const { status } = await body(c, z.object({ status: z.enum(['draft', 'published', 'archived']) }))
  const p = await Product.findOneAndUpdate({ slug: parse(slug, c.req.param('slug')) }, { status }, { returnDocument: 'after' }).lean()
  if (!p) throw notFound('Product not found.')
  await logActivity('product', `${p.name} ${status === 'published' ? 'published' : status === 'archived' ? 'archived' : 'unpublished'}`, c.get('user')!.name, p.slug)
  return ok(c, { product: adminProduct(p as never, (await slugMap()).get(String(p.category)) ?? '') })
})

/** Products that have ever been ordered or purchased can't be deleted: archive them instead. */
adminCatalog.delete('/products/:slug', async (c) => {
  const p = await Product.findOne({ slug: parse(slug, c.req.param('slug')) })
  if (!p) throw notFound('Product not found.')
  const [inOrders, inPurchases] = await Promise.all([Order.exists({ 'items.product': p._id }), Purchase.exists({ 'items.product': p._id })])
  if (inOrders || inPurchases) throw conflict('This product is in past orders or purchases, so it can’t be deleted. Archive it instead to hide it from the shop.', 'IN_USE')
  await InventoryMovement.deleteMany({ product: p._id })
  await p.deleteOne()
  await logActivity('product', `Product deleted: ${p.name}`, c.get('user')!.name)
  return ok(c, { deleted: true })
})

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */

const CategoryInput = z.object({
  name: z.string().trim().min(2, 'Give the category a name.').max(60),
  slug: slug.optional(),
  tagline: z.string().trim().max(120).default(''),
  description: z.string().trim().max(600).default(''),
  image: z.string().trim().max(500).regex(/^(https:\/\/|\/api\/uploads\/)/, 'Upload an image.'),
  active: z.boolean().default(true),
  seoTitle: z.string().trim().max(70).optional(),
  seoDescription: z.string().trim().max(160).optional(),
})

const adminCategory = (cat: { _id: Types.ObjectId; name: string; slug: string; tagline?: string; description?: string; image?: string; order?: number; active?: boolean }, count: number) => ({
  _id: String(cat._id), id: cat.slug, name: cat.name, tagline: cat.tagline ?? '', description: cat.description ?? '', image: cat.image ?? '', order: cat.order ?? 0, active: cat.active !== false, products: count,
})

adminCatalog.get('/categories', async (c) => {
  const [cats, counts] = await Promise.all([Category.find().sort({ order: 1, name: 1 }).lean(), Product.aggregate<{ _id: Types.ObjectId; n: number }>([{ $match: { status: { $ne: 'archived' } } }, { $group: { _id: '$category', n: { $sum: 1 } } }])])
  const byId = new Map(counts.map((x) => [String(x._id), x.n]))
  return ok(c, { categories: cats.map((x) => adminCategory(x as never, byId.get(String(x._id)) ?? 0)) })
})

adminCatalog.post('/categories', async (c) => {
  const input = await body(c, CategoryInput)
  const s = input.slug ?? toSlug(input.name)
  if (await Category.exists({ $or: [{ slug: s }, { name: new RegExp(`^${input.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }] })) throw badRequest('A category with this name already exists.', { name: 'Already exists.' })
  const last = await Category.findOne().sort({ order: -1 }).select('order').lean()
  const cat = await Category.create({ ...input, slug: s, order: (last?.order ?? 0) + 1 })
  await logActivity('category', `Category added: ${cat.name}`, c.get('user')!.name, cat.slug)
  return ok(c, { category: adminCategory(cat.toObject() as never, 0) }, 201)
})

adminCatalog.put('/categories/:id', async (c) => {
  const id = parse(objectId, c.req.param('id'))
  const input = await body(c, CategoryInput)
  const s = input.slug
  if (await Category.exists({ _id: { $ne: id }, $or: [{ name: new RegExp(`^${input.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }, ...(s ? [{ slug: s }] : [])] })) throw badRequest('A category with this name already exists.', { name: 'Already exists.' })
  const cat = await Category.findByIdAndUpdate(id, { ...input, ...(s ? { slug: s } : {}) }, { returnDocument: 'after' }).lean()
  if (!cat) throw notFound('Category not found.')
  const n = await Product.countDocuments({ category: id, status: { $ne: 'archived' } })
  return ok(c, { category: adminCategory(cat as never, n) })
})

adminCatalog.post('/categories/reorder', async (c) => {
  const { ids } = await body(c, z.object({ ids: z.array(objectId).min(1).max(200) }))
  await Category.bulkWrite(ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { order: i + 1 } } } })))
  return ok(c, { reordered: true })
})

/** A category with products can't be deleted (move or archive them first). */
adminCatalog.delete('/categories/:id', async (c) => {
  const id = parse(objectId, c.req.param('id'))
  const n = await Product.countDocuments({ category: id })
  if (n) throw conflict(`This category still has ${n} product${n === 1 ? '' : 's'}. Move them to another category first, or turn off “Show in store” to hide it.`, 'IN_USE')
  const cat = await Category.findByIdAndDelete(id).lean()
  if (!cat) throw notFound('Category not found.')
  await logActivity('category', `Category deleted: ${cat.name}`, c.get('user')!.name)
  return ok(c, { deleted: true })
})
