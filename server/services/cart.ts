import { randomBytes } from 'node:crypto'
import type { Context } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'
import type { Types } from 'mongoose'
import { isProd } from '../env'
import type { AppEnv } from '../lib/auth'
import { Cart } from '../models/Cart'
import { Product } from '../models/Product'
import { priceCart, type Quote } from './pricing'

export const GUEST_COOKIE = 'ly_guest'
const GUEST_DAYS = 60
const guestExpiry = () => new Date(Date.now() + GUEST_DAYS * 86400_000)

type Owner = { user: Types.ObjectId } | { guest: string }

/** The cart owner for this request. A guest id is only created when `create` is set (first write). */
export function cartOwner(c: Context<AppEnv>, create: boolean): Owner | null {
  const user = c.get('user')
  if (user) return { user: user._id }
  let guest = getCookie(c, GUEST_COOKIE)
  if (guest && !/^[a-f\d]{48}$/.test(guest)) guest = undefined
  if (!guest) {
    if (!create) return null
    guest = randomBytes(24).toString('hex')
  }
  setCookie(c, GUEST_COOKIE, guest, { httpOnly: true, secure: isProd(), sameSite: 'Lax', path: '/', maxAge: GUEST_DAYS * 86400 })
  return { guest }
}

export async function findCart(owner: Owner | null) {
  if (!owner) return null
  return Cart.findOne(owner)
}

export async function getOrCreateCart(owner: Owner) {
  const update = 'guest' in owner ? { $set: { expiresAt: guestExpiry() } } : {}
  return (await Cart.findOneAndUpdate(owner, { $setOnInsert: { ...owner, items: [], wishlist: [] }, ...update }, { upsert: true, returnDocument: 'after' }))!
}

/** What the browser receives: priced lines, totals and the wishlist (published products only). */
export async function cartView(cart: { items: { product: Types.ObjectId; variant: Types.ObjectId; qty: number }[]; wishlist: Types.ObjectId[]; coupon?: string | null } | null, who: { user?: Types.ObjectId } = {}) {
  const quote: Quote = await priceCart(cart?.items ?? [], cart?.coupon ?? null, who)
  const wish = cart?.wishlist.length ? await Product.find({ _id: { $in: cart.wishlist }, status: 'published' }).select('slug').lean() : []
  return {
    lines: quote.lines.map((l) => ({
      key: l.key, productId: l.slug, variant: l.variantName || undefined, qty: l.qty, name: l.name, image: l.image,
      unitPrice: l.unitPrice, lineTotal: l.lineTotal, available: l.available, issue: l.issue ?? null,
    })),
    wishlist: wish.map((w) => w.slug),
    coupon: quote.coupon ? { code: quote.coupon.code, label: quote.coupon.label } : cart?.coupon ? { code: cart.coupon, label: '' } : null,
    quote: { count: quote.count, subtotal: quote.subtotal, discount: quote.discount, delivery: quote.delivery, total: quote.total, freeDeliveryOver: quote.freeDeliveryOver, couponError: quote.couponError, blocked: quote.blocked },
  }
}
export type CartView = Awaited<ReturnType<typeof cartView>>

/**
 * After sign-in: moves the guest's bag and wishlist into the account (quantities
 * added together, capped at 99) and deletes the guest cart.
 */
export async function mergeGuestCart(c: Context<AppEnv>, userId: Types.ObjectId) {
  const guest = getCookie(c, GUEST_COOKIE)
  if (!guest || !/^[a-f\d]{48}$/.test(guest)) return
  const guestCart = await Cart.findOne({ guest })
  if (!guestCart) return
  const mine = await getOrCreateCart({ user: userId })
  for (const it of guestCart.items) {
    const same = mine.items.find((m) => String(m.variant) === String(it.variant))
    if (same) same.qty = Math.min(99, same.qty + it.qty)
    else mine.items.push({ product: it.product, variant: it.variant, qty: it.qty })
  }
  for (const w of guestCart.wishlist) if (!mine.wishlist.some((x) => String(x) === String(w))) mine.wishlist.push(w)
  if (!mine.coupon && guestCart.coupon) mine.coupon = guestCart.coupon
  await mine.save()
  await guestCart.deleteOne()
}
