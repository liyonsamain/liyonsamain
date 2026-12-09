import { Hono } from 'hono'
import { z } from 'zod'
import type { AppEnv } from '../lib/auth'
import { notFound, ok, parse } from '../lib/http'
import { escapeRegex, slug } from '../lib/validate'
import { Product } from '../models/Product'
import { activeCategories, catalogSnapshot, publicCategory, publicProduct, PUBLIC_PRODUCT_FIELDS, SORTS, type SortKey } from '../services/catalog'

export const catalog = new Hono<AppEnv>()

/** Short shared cache: the catalogue changes rarely, and stock is re-checked at checkout. */
const cachePublic = (c: { header: (k: string, v: string) => void }) => c.header('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=300')

catalog.get('/catalog', async (c) => {
  cachePublic(c)
  return ok(c, await catalogSnapshot())
})

catalog.get('/categories', async (c) => {
  cachePublic(c)
  const { cats } = await activeCategories()
  return ok(c, { categories: cats.map(publicCategory) })
})

catalog.get('/categories/:slug', async (c) => {
  const s = parse(slug, c.req.param('slug'))
  const { cats } = await activeCategories()
  const cat = cats.find((x) => x.slug === s)
  if (!cat) throw notFound('This collection doesn’t exist.')
  cachePublic(c)
  return ok(c, { category: publicCategory(cat) })
})

const csv = z.string().optional().transform((v) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 20) : []))
const ListQuery = z.object({
  q: z.string().trim().max(80).optional(),
  category: csv,
  type: csv,
  minPrice: z.coerce.number().int().min(0).max(1_000_000).optional(),
  maxPrice: z.coerce.number().int().min(0).max(1_000_000).optional(),
  availability: z.enum(['in', 'out']).optional(),
  flags: csv.pipe(z.array(z.enum(['new', 'best', 'sale', 'featured']))),
  sort: z.enum(Object.keys(SORTS) as [SortKey, ...SortKey[]]).default('featured'),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(24),
})

/** Product listing with filters, sorting and pagination (all done in the database). */
catalog.get('/products', async (c) => {
  const q = parse(ListQuery, c.req.query())
  const { cats, slugById } = await activeCategories()
  const allowed = q.category.length ? cats.filter((x) => q.category.includes(x.slug)) : cats
  const filter: Record<string, unknown> = { status: 'published', category: { $in: allowed.map((x) => x._id) } }
  if (q.type.length) filter.type = { $in: q.type }
  if (q.minPrice !== undefined || q.maxPrice !== undefined) filter.price = { ...(q.minPrice !== undefined ? { $gte: q.minPrice } : {}), ...(q.maxPrice !== undefined ? { $lte: q.maxPrice } : {}) }
  if (q.availability === 'in') filter.variants = { $elemMatch: { active: { $ne: false }, stock: { $gt: 0 } } }
  if (q.availability === 'out') filter.variants = { $not: { $elemMatch: { active: { $ne: false }, stock: { $gt: 0 } } } }
  if (q.flags.includes('new')) filter.isNewArrival = true
  if (q.flags.includes('best')) filter.bestSeller = true
  if (q.flags.includes('featured')) filter.featured = true
  if (q.flags.includes('sale')) filter.$expr = { $gt: ['$originalPrice', '$price'] }
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i')
    filter.$or = [{ name: rx }, { shortDescription: rx }, { sku: rx }]
  }
  const [total, docs] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter).select(PUBLIC_PRODUCT_FIELDS).sort(SORTS[q.sort]).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
  ])
  cachePublic(c)
  return ok(c, {
    products: docs.map((p) => publicProduct(p as never, slugById.get(String(p.category))!)),
    page: q.page, limit: q.limit, total, pages: Math.max(1, Math.ceil(total / q.limit)),
  })
})

catalog.get('/products/:slug', async (c) => {
  const s = parse(slug, c.req.param('slug'))
  const { slugById } = await activeCategories()
  const doc = await Product.findOne({ slug: s, status: 'published' }).select(PUBLIC_PRODUCT_FIELDS).lean()
  if (!doc || !slugById.has(String(doc.category))) throw notFound('This product isn’t available.')
  const related = await Product.find({ status: 'published', category: doc.category, _id: { $ne: doc._id } }).select(PUBLIC_PRODUCT_FIELDS).sort(SORTS.featured).limit(4).lean()
  const cat = slugById.get(String(doc.category))!
  cachePublic(c)
  return ok(c, { product: publicProduct(doc as never, cat), related: related.map((p) => publicProduct(p as never, cat)) })
})

/** Search-as-you-type suggestions (name matches first). */
catalog.get('/search/suggest', async (c) => {
  const { q } = parse(z.object({ q: z.string().trim().min(1).max(80) }), c.req.query())
  const { cats, slugById } = await activeCategories()
  const rx = new RegExp(escapeRegex(q), 'i')
  const docs = await Product.find({ status: 'published', category: { $in: cats.map((x) => x._id) }, $or: [{ name: rx }, { shortDescription: rx }] })
    .select(PUBLIC_PRODUCT_FIELDS).sort(SORTS.featured).limit(6).lean()
  cachePublic(c)
  return ok(c, { products: docs.map((p) => publicProduct(p as never, slugById.get(String(p.category))!)) })
})
