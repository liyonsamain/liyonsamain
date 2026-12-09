import { Hono } from 'hono'
import { z } from 'zod'
import type { AppEnv } from '../lib/auth'
import { badRequest, body, notFound, ok } from '../lib/http'
import { rateLimit } from '../lib/security'
import { slug } from '../lib/validate'
import { Product } from '../models/Product'
import { cartOwner, cartView, findCart, getOrCreateCart } from '../services/cart'
import { checkCoupon } from '../services/pricing'

/** Bag and wishlist for guests (cookie) and signed-in customers (account). */
export const cart = new Hono<AppEnv>()

const ItemSchema = z.object({
  product: slug,
  /** Option name, e.g. "Blush". Omit for products without options. */
  variant: z.string().trim().max(40).optional(),
  qty: z.number().int().min(0).max(99),
})

/** Resolves a published product and the requested (or first in-stock) variant. */
async function resolve(productSlug: string, variantName?: string) {
  const p = await Product.findOne({ slug: productSlug, status: 'published' }).lean()
  if (!p) throw notFound('This product isn’t available any more.')
  const active = p.variants.filter((v) => v.active !== false) as { _id: import('mongoose').Types.ObjectId; name: string; stock: number }[]
  const v = variantName ? active.find((x) => x.name === variantName) : (active.find((x) => x.stock > 0) ?? active[0])
  if (!v) throw badRequest(variantName ? `“${variantName}” isn’t an option for ${p.name}.` : `${p.name} isn’t available.`)
  return { p, v }
}

const who = (c: { get: (k: 'user') => { _id: import('mongoose').Types.ObjectId } | null }) => { const u = c.get('user'); return u ? { user: u._id } : {} }

cart.get('/', async (c) => ok(c, await cartView(await findCart(cartOwner(c, false)), who(c))))

/** Adds to the bag. Quantity is capped to the stock left, with a notice. */
cart.post('/items', rateLimit('cart', 120, 60), async (c) => {
  const input = await body(c, ItemSchema.extend({ qty: z.number().int().min(1).max(99).default(1) }))
  const { p, v } = await resolve(input.product, input.variant)
  if (v.stock <= 0) throw badRequest(`Sorry, ${p.name}${v.name !== 'Default' ? ` (${v.name})` : ''} is sold out.`)
  const doc = await getOrCreateCart(cartOwner(c, true)!)
  const line = doc.items.find((i) => String(i.variant) === String(v._id))
  const wanted = (line?.qty ?? 0) + input.qty
  const qty = Math.min(wanted, v.stock, 99)
  if (line) line.qty = qty
  else doc.items.push({ product: p._id, variant: v._id, qty })
  await doc.save()
  const notice = qty < wanted ? `Only ${v.stock} left, so your bag has ${qty}.` : null
  return ok(c, { ...(await cartView(doc, who(c))), notice })
})

/** Sets a line's quantity (0 removes it). */
cart.patch('/items', rateLimit('cart', 120, 60), async (c) => {
  const input = await body(c, ItemSchema)
  const doc = await getOrCreateCart(cartOwner(c, true)!)
  const p = await Product.findOne({ slug: input.product }).select('variants name').lean()
  const v = p?.variants.find((x) => (input.variant ? x.name === input.variant : true)) as { _id: unknown; stock: number } | undefined
  const idx = v ? doc.items.findIndex((i) => String(i.variant) === String(v._id)) : -1
  let notice: string | null = null
  if (idx >= 0) {
    if (input.qty === 0) doc.items.splice(idx, 1)
    else {
      const qty = Math.min(input.qty, Math.max(1, v!.stock))
      if (qty < input.qty) notice = `Only ${v!.stock} left.`
      doc.items[idx].qty = qty
    }
    await doc.save()
  }
  return ok(c, { ...(await cartView(doc, who(c))), notice })
})

cart.delete('/', async (c) => {
  const doc = await findCart(cartOwner(c, false))
  if (doc) { doc.set({ items: [], coupon: null }); await doc.save() }
  return ok(c, await cartView(doc, who(c)))
})

/** Applies a coupon after validating it against the current bag. */
cart.post('/coupon', rateLimit('coupon', 20, 600), async (c) => {
  const { code } = await body(c, z.object({ code: z.string().trim().min(1, 'Enter a code.').max(20) }))
  const doc = await getOrCreateCart(cartOwner(c, true)!)
  const before = await cartView(doc, who(c))
  const check = await checkCoupon(code, before.quote.subtotal, who(c))
  if (!check.ok) throw badRequest(check.error, { code: check.error })
  doc.coupon = check.coupon.code
  await doc.save()
  return ok(c, await cartView(doc, who(c)))
})

cart.delete('/coupon', async (c) => {
  const doc = await findCart(cartOwner(c, false))
  if (doc) { doc.coupon = null; await doc.save() }
  return ok(c, await cartView(doc, who(c)))
})

/** Adds or removes a product from the wishlist. */
cart.post('/wishlist', rateLimit('wishlist', 120, 60), async (c) => {
  const { product } = await body(c, z.object({ product: slug }))
  const p = await Product.findOne({ slug: product, status: 'published' }).select('_id').lean()
  if (!p) throw notFound('This product isn’t available any more.')
  const doc = await getOrCreateCart(cartOwner(c, true)!)
  const i = doc.wishlist.findIndex((w) => String(w) === String(p._id))
  const saved = i < 0
  if (saved) doc.wishlist.unshift(p._id)
  else doc.wishlist.splice(i, 1)
  await doc.save()
  return ok(c, { ...(await cartView(doc, who(c))), saved })
})
