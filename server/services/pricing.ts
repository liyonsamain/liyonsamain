import type { ClientSession, Types } from 'mongoose'
import { Category } from '../models/Category'
import { Coupon, type CouponT } from '../models/Coupon'
import { Order } from '../models/Order'
import { Product } from '../models/Product'
import { getSettings } from '../models/Settings'

/**
 * The single source of truth for what a cart costs. Prices, stock, coupons and delivery
 * are always read from the database here; nothing the browser sends is trusted.
 */

export type CartItemInput = { product: Types.ObjectId; variant: Types.ObjectId; qty: number }
export type LineIssue = 'unavailable' | 'insufficient_stock'

export type PricedLine = {
  key: string
  product: Types.ObjectId
  variant: Types.ObjectId
  slug: string
  sku: string
  name: string
  variantName: string
  image: string
  unitPrice: number
  unitCost: number
  qty: number
  available: number
  lineTotal: number
  issue?: LineIssue
}

export type Quote = {
  lines: PricedLine[]
  count: number
  subtotal: number
  discount: number
  delivery: number
  total: number
  freeDeliveryOver: number
  coupon: { code: string; label: string; type: 'percentage' | 'fixed'; value: number } | null
  couponError: string | null
  /** True when any line is unavailable or short of stock; checkout is refused until fixed. */
  blocked: boolean
}

export const variantKey = (slug: string, variantName: string) => `${slug}|${variantName === 'Default' ? '' : variantName}`

export const couponLabel = (c: Pick<CouponT, 'type' | 'value'>) => (c.type === 'percentage' ? `${c.value}% off` : `Rs. ${c.value.toLocaleString('en-LK')} off`)

type CouponCheck = { ok: true; coupon: CouponT & { _id: Types.ObjectId } } | { ok: false; error: string }

/** Validates a coupon for a subtotal and (optionally) a customer. */
export async function checkCoupon(code: string, subtotal: number, who: { user?: Types.ObjectId; phone?: string } = {}, session?: ClientSession): Promise<CouponCheck> {
  const c = await Coupon.findOne({ code: code.trim().toUpperCase() }).session(session ?? null).lean()
  const now = new Date()
  if (!c) return { ok: false, error: 'That code doesn’t look right. Check the spelling and try again.' }
  if (!c.active) return { ok: false, error: 'Sorry, this code isn’t available right now.' }
  if (c.startsAt && c.startsAt > now) return { ok: false, error: 'This code isn’t active yet.' }
  if (c.expiresAt && c.expiresAt < now) return { ok: false, error: 'Sorry, this code has expired.' }
  if (c.usageLimit && c.used >= c.usageLimit) return { ok: false, error: 'Sorry, this code has been fully used.' }
  if (subtotal < c.minOrder) return { ok: false, error: `This code works on orders of Rs. ${c.minOrder.toLocaleString('en-LK')} or more. Add Rs. ${(c.minOrder - subtotal).toLocaleString('en-LK')} to use it.` }
  if (c.perCustomerLimit && (who.user || who.phone)) {
    const or: Record<string, unknown>[] = []
    if (who.user) or.push({ user: who.user })
    if (who.phone) or.push({ 'customer.phone': who.phone })
    const usedBy = await Order.countDocuments({ 'coupon.code': c.code, status: { $ne: 'Cancelled' }, $or: or }).session(session ?? null)
    if (usedBy >= c.perCustomerLimit) return { ok: false, error: 'You’ve already used this code.' }
  }
  return { ok: true, coupon: c as CouponT & { _id: Types.ObjectId } }
}

export function discountFor(c: Pick<CouponT, 'type' | 'value' | 'maxDiscount'>, subtotal: number) {
  let d = c.type === 'percentage' ? Math.round((subtotal * c.value) / 100) : c.value
  if (c.type === 'percentage' && c.maxDiscount) d = Math.min(d, c.maxDiscount)
  return Math.max(0, Math.min(d, subtotal))
}

export async function priceCart(items: CartItemInput[], couponCode: string | null, who: { user?: Types.ObjectId; phone?: string } = {}, session?: ClientSession): Promise<Quote> {
  const settings = await getSettings()
  const ids = [...new Set(items.map((i) => String(i.product)))]
  const [docs, activeCats] = await Promise.all([
    Product.find({ _id: { $in: ids } }).session(session ?? null).lean(),
    Category.find({ active: true }).select('_id').session(session ?? null).lean(),
  ])
  const byId = new Map(docs.map((d) => [String(d._id), d]))
  const liveCats = new Set(activeCats.map((c) => String(c._id)))

  const lines: PricedLine[] = []
  for (const it of items) {
    const p = byId.get(String(it.product))
    const v = p?.variants.find((x) => String((x as { _id: Types.ObjectId })._id) === String(it.variant)) as ({ _id: Types.ObjectId; name: string; sku: string; stock: number; active?: boolean } | undefined)
    if (!p || !v) continue // Deleted product or variant: drop silently, nothing to show.
    const sellable = p.status === 'published' && v.active !== false && liveCats.has(String(p.category))
    const available = sellable ? v.stock : 0
    const issue: LineIssue | undefined = !sellable || available === 0 ? 'unavailable' : available < it.qty ? 'insufficient_stock' : undefined
    lines.push({
      key: variantKey(p.slug, v.name), product: p._id, variant: v._id, slug: p.slug, sku: v.sku, name: p.name, variantName: v.name === 'Default' ? '' : v.name,
      image: p.images?.[0]?.url ?? '', unitPrice: p.price, unitCost: p.costPrice, qty: it.qty, available, lineTotal: issue === 'unavailable' ? 0 : p.price * it.qty, issue,
    })
  }

  const subtotal = lines.reduce((t, l) => t + l.lineTotal, 0)
  let discount = 0
  let coupon: Quote['coupon'] = null
  let couponError: string | null = null
  if (couponCode) {
    const check = await checkCoupon(couponCode, subtotal, who, session)
    if (check.ok) {
      discount = discountFor(check.coupon, subtotal)
      coupon = { code: check.coupon.code, label: couponLabel(check.coupon), type: check.coupon.type, value: check.coupon.value }
    } else couponError = check.error
  }
  const freeOver = settings.delivery.freeOver
  const delivery = subtotal === 0 || (freeOver > 0 && subtotal >= freeOver) ? 0 : settings.delivery.fee
  return {
    lines,
    count: lines.filter((l) => l.issue !== 'unavailable').reduce((t, l) => t + l.qty, 0),
    subtotal, discount, delivery, total: subtotal - discount + delivery, freeDeliveryOver: freeOver,
    coupon, couponError, blocked: lines.some((l) => l.issue),
  }
}
