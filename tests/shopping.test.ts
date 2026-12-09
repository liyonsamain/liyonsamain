import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { Coupon } from '../server/models/Coupon'
import { InventoryMovement } from '../server/models/InventoryMovement'
import { Order } from '../server/models/Order'
import { Product } from '../server/models/Product'
import { Settings } from '../server/models/Settings'
import { seedDatabase } from '../server/seed'
import { Client, phone } from './helpers'

type Line = { key: string; productId: string; variant?: string; qty: number; unitPrice: number; lineTotal: number; available: number; issue: string | null }
type CartRes = { lines: Line[]; wishlist: string[]; coupon: { code: string; label: string } | null; quote: { subtotal: number; discount: number; delivery: number; total: number; count: number; couponError: string | null; blocked: boolean }; notice?: string | null; saved?: boolean }
type OrderRes = { order: { number: string; status: string; subtotal: number; discount: number; delivery: number; total: number; items: { productId: string; qty: number; unitPrice: number }[]; payment: { method: string; status: string }; canCancel: boolean; history: { status: string }[] }; accessToken: string | null; replay: boolean }

const ADDRESS = { line: '24/3 Temple Road', city: 'Nugegoda', district: 'Colombo' }
const details = (p = phone()) => ({ customer: { name: 'Sanduni Perera', phone: p }, address: ADDRESS, payment: 'cod' })
const checkout = (c: Client, body: unknown = details(), key = randomUUID()) => c.post<OrderRes>('/api/checkout', body, { 'idempotency-key': key })
const add = (c: Client, product: string, qty = 1, variant?: string) => c.post<CartRes>('/api/cart/items', { product, qty, variant })
const stockOf = async (slug: string, variant?: string) => {
  const p = await Product.findOne({ slug }).lean()
  return p!.variants.filter((v) => !variant || v.name === variant).reduce((t, v) => t + v.stock, 0)
}

beforeAll(async () => { await seedDatabase() })

describe('cart', () => {
  it('keeps a guest bag with server prices, across requests', async () => {
    const c = new Client()
    const res = await add(c, 'satin-scrunchie', 2, 'Pinks')
    expect(res.status).toBe(200)
    expect(c.cookies.get('ly_guest')).toMatch(/^[a-f\d]{48}$/)
    const again = await c.get<CartRes>('/api/cart')
    expect(again.body.data.lines).toEqual([expect.objectContaining({ productId: 'satin-scrunchie', variant: 'Pinks', qty: 2, unitPrice: 390, lineTotal: 780 })])
    expect(again.body.data.quote).toMatchObject({ subtotal: 780, delivery: 400, total: 1180, count: 2 })
  })

  it('picks an in-stock option when none is given, and caps quantity at the stock left', async () => {
    const c = new Client()
    const left = await stockOf('teddy-gift-box')
    const res = await add(c, 'teddy-gift-box', 50)
    expect(res.body.data.lines[0].qty).toBe(left)
    expect(res.body.data.notice).toMatch(new RegExp(`Only ${left} left`))
  })

  it('refuses sold-out products, unknown options and unknown products', async () => {
    const c = new Client()
    expect((await add(c, 'mini-travel-pouch')).status).toBe(400)
    expect((await add(c, 'satin-scrunchie', 1, 'Neon')).status).toBe(400)
    expect((await add(c, 'no-such-thing')).status).toBe(404)
    expect((await add(c, 'satin-scrunchie', 0)).status).toBe(400)
  })

  it('updates and removes lines', async () => {
    const c = new Client()
    await add(c, 'kawaii-sticker-pack', 1)
    const up = await c.call<CartRes>('PATCH', '/api/cart/items', { product: 'kawaii-sticker-pack', qty: 3 })
    expect(up.body.data.lines[0].qty).toBe(3)
    const gone = await c.call<CartRes>('PATCH', '/api/cart/items', { product: 'kawaii-sticker-pack', qty: 0 })
    expect(gone.body.data.lines).toHaveLength(0)
  })

  it('gives free delivery from Rs. 5,000', async () => {
    const c = new Client()
    const res = await add(c, 'birthday-gift-set', 3)
    expect(res.body.data.quote).toMatchObject({ subtotal: 6870, delivery: 0, total: 6870 })
  })

  it('toggles the wishlist', async () => {
    const c = new Client()
    const on = await c.post<CartRes>('/api/cart/wishlist', { product: 'heart-necklace' })
    expect(on.body.data).toMatchObject({ saved: true, wishlist: ['heart-necklace'] })
    const off = await c.post<CartRes>('/api/cart/wishlist', { product: 'heart-necklace' })
    expect(off.body.data).toMatchObject({ saved: false, wishlist: [] })
  })
})

describe('coupons', () => {
  it('applies a valid code, with the discount worked out on the server', async () => {
    const c = new Client()
    await add(c, 'claw-clip-multipack', 2) // 1,980
    const res = await c.post<CartRes>('/api/cart/coupon', { code: 'cute10' })
    expect(res.status).toBe(200)
    expect(res.body.data.coupon).toMatchObject({ code: 'CUTE10', label: '10% off' })
    expect(res.body.data.quote).toMatchObject({ subtotal: 1980, discount: 198, delivery: 400, total: 2182 })
  })

  it('explains why a code can’t be used', async () => {
    const c = new Client()
    await add(c, 'kawaii-sticker-pack', 1) // 350
    expect((await c.post('/api/cart/coupon', { code: 'CUTE10' })).body.error.message).toMatch(/orders of Rs\. 1,500/)
    expect((await c.post('/api/cart/coupon', { code: 'LAUNCH15' })).body.error.message).toMatch(/expired/)
    expect((await c.post('/api/cart/coupon', { code: 'TIKTOK5' })).body.error.message).toMatch(/isn’t available/)
    expect((await c.post('/api/cart/coupon', { code: 'NOPE99' })).body.error.message).toMatch(/doesn’t look right/)
  })

  it('stops applying when the bag drops below the minimum', async () => {
    const c = new Client()
    await add(c, 'claw-clip-multipack', 2)
    await c.post('/api/cart/coupon', { code: 'CUTE10' })
    const res = await c.call<CartRes>('PATCH', '/api/cart/items', { product: 'claw-clip-multipack', qty: 1 })
    expect(res.body.data.quote.discount).toBe(0)
    expect(res.body.data.quote.couponError).toMatch(/Rs\. 1,500/)
  })
})

describe('checkout', () => {
  it('places a COD order: server prices, stock taken and logged, bag emptied, coupon counted', async () => {
    const c = new Client()
    const before = await stockOf('bunny-notebook')
    const usedBefore = (await Coupon.findOne({ code: 'BESTIE200' }).lean())!.used
    await add(c, 'bunny-notebook', 3) // 1,770
    await c.post('/api/cart/coupon', { code: 'BESTIE200' })
    const res = await checkout(c)
    expect(res.status).toBe(201)
    const o = res.body.data.order
    expect(o.number).toMatch(/^LY-1\d{4}$/)
    expect(o).toMatchObject({ status: 'Pending', subtotal: 1770, discount: 200, delivery: 400, total: 1970, payment: { method: 'cod', status: 'Pending' } })
    expect(await stockOf('bunny-notebook')).toBe(before - 3)
    expect(await InventoryMovement.countDocuments({ 'ref.label': o.number, type: 'sale' })).toBe(1)
    expect((await Coupon.findOne({ code: 'BESTIE200' }).lean())!.used).toBe(usedBefore + 1)
    expect((await c.get<CartRes>('/api/cart')).body.data.lines).toHaveLength(0)
    const saved = await Order.findOne({ number: o.number }).lean()
    expect(saved!.items[0]).toMatchObject({ name: 'Bunny A5 Notebook', unitPrice: 590, qty: 3, unitCost: 248 })
  })

  it('ignores prices and totals sent by the browser', async () => {
    const c = new Client()
    await add(c, 'heart-necklace', 1)
    const res = await checkout(c, { ...details(), total: 1, subtotal: 1, items: [{ product: 'heart-necklace', price: 1 }], discount: 990 })
    expect(res.body.data.order).toMatchObject({ subtotal: 990, discount: 0, total: 1390 })
  })

  it('returns the same order when the same checkout is submitted twice', async () => {
    const c = new Client()
    await add(c, 'washi-tape-set', 1)
    const before = await stockOf('washi-tape-set')
    const key = randomUUID()
    const body = details()
    const [a, b] = await Promise.all([checkout(c, body, key), checkout(c, body, key)])
    expect([a.status, b.status].sort()).toEqual([200, 201])
    expect(a.body.data.order.number).toBe(b.body.data.order.number)
    expect(await stockOf('washi-tape-set')).toBe(before - 1)
    expect(await Order.countDocuments({ idempotencyKey: key })).toBe(1)
  })

  it('sells the last item to exactly one of two customers checking out at once', async () => {
    await Product.updateOne({ slug: 'pearl-ring-set' }, { $set: { 'variants.0.stock': 1 } })
    const a = new Client(), b = new Client()
    await add(a, 'pearl-ring-set', 1)
    await add(b, 'pearl-ring-set', 1)
    const results = await Promise.all([checkout(a), checkout(b)])
    expect(results.map((r) => r.status).sort()).toEqual([201, 409])
    const loser = results.find((r) => r.status === 409)!
    expect(loser.body.error.code).toMatch(/OUT_OF_STOCK|CART_CHANGED/)
    expect(await stockOf('pearl-ring-set')).toBe(0)
    const p = await Product.findOne({ slug: 'pearl-ring-set' }).lean()
    expect(await InventoryMovement.countDocuments({ product: p!._id, type: 'sale' })).toBe(1)
  })

  it('stops checkout when stock ran out after adding to the bag', async () => {
    const c = new Client()
    await add(c, 'gold-bow-earrings', 2)
    await Product.updateOne({ slug: 'gold-bow-earrings' }, { $set: { 'variants.0.stock': 1 } })
    const res = await checkout(c)
    expect(res.status).toBe(409)
    expect(res.body.error).toMatchObject({ code: 'CART_CHANGED', issues: [expect.objectContaining({ issue: 'insufficient_stock', available: 1 })] })
    expect(await stockOf('gold-bow-earrings')).toBe(1)
  })

  it('validates details and requires a key and a non-empty bag', async () => {
    const c = new Client()
    expect((await checkout(c)).body.error.code).toBe('CART_EMPTY')
    await add(c, 'pastel-bracelet', 1)
    const bad = await checkout(c, { customer: { name: 'S', phone: '123' }, address: { line: 'x', city: '', district: 'Atlantis' }, payment: 'cod' })
    expect(bad.status).toBe(400)
    expect(Object.keys(bad.body.error.fields!)).toEqual(expect.arrayContaining(['customer.name', 'customer.phone', 'address.line', 'address.city', 'address.district']))
    expect((await c.post('/api/checkout', details())).status).toBe(400)
  })

  it('refuses online payment until a gateway is set up, and COD above the limit', async () => {
    const c = new Client()
    await add(c, 'pastel-bracelet', 1)
    expect((await checkout(c, { ...details(), payment: 'online' })).body.error.message).toMatch(/Online payment isn’t available/)
    await add(c, 'birthday-gift-set', 6)
    await add(c, 'teddy-gift-box', 2)
    expect((await checkout(c)).body.error.message).toMatch(/up to Rs\. 15,000/)
  })

  it('refuses guest checkout when the store requires accounts', async () => {
    await Settings.updateOne({ _id: 'store' }, { $set: { 'orders.guestCheckout': false } }, { upsert: true })
    const c = new Client()
    await add(c, 'pastel-bracelet', 1)
    expect((await checkout(c)).status).toBe(401)
    await Settings.updateOne({ _id: 'store' }, { $set: { 'orders.guestCheckout': true } })
  })
})

describe('after the order', () => {
  it('lets a guest view their order only with its private token', async () => {
    const c = new Client()
    await add(c, 'pencil-case', 1)
    const { order, accessToken } = (await checkout(c)).body.data
    expect((await new Client().get(`/api/orders/${order.number}`)).status).toBe(404)
    expect((await new Client().get(`/api/orders/${order.number}?token=${accessToken}`)).status).toBe(200)
  })

  it('tracks with the order number and mobile in any format', async () => {
    const c = new Client()
    const p = phone()
    await add(c, 'pencil-case', 1)
    const { order } = (await checkout(c, details(p))).body.data
    expect((await new Client().post('/api/orders/track', { number: order.number.toLowerCase(), phone: `+94 ${p.slice(1)}` })).status).toBe(200)
    expect((await new Client().post('/api/orders/track', { number: order.number, phone: '0700000000' })).status).toBe(404)
  })

  it('cancels once, restoring stock and the coupon exactly once', async () => {
    const c = new Client()
    const before = await stockOf('heart-compact-mirror')
    await add(c, 'heart-compact-mirror', 3) // 1,950
    await c.post('/api/cart/coupon', { code: 'CUTE10' })
    const usedBefore = (await Coupon.findOne({ code: 'CUTE10' }).lean())!.used
    const { order, accessToken } = (await checkout(c)).body.data
    expect(order.canCancel).toBe(true)
    expect(await stockOf('heart-compact-mirror')).toBe(before - 3)

    const guest = new Client()
    const [x, y] = await Promise.all([
      guest.post<OrderRes>(`/api/orders/${order.number}/cancel?token=${accessToken}`),
      guest.post<OrderRes>(`/api/orders/${order.number}/cancel?token=${accessToken}`),
    ])
    expect([x.status, y.status]).toContain(200)
    expect([x.status, y.status].filter((s) => s === 200)).toHaveLength(1)
    expect(await stockOf('heart-compact-mirror')).toBe(before)
    expect((await Coupon.findOne({ code: 'CUTE10' }).lean())!.used).toBe(usedBefore)
    const doc = await Order.findOne({ number: order.number }).lean()
    expect(await InventoryMovement.countDocuments({ 'ref.id': doc!._id, type: 'cancellation_restock' })).toBe(1)
    expect(doc!.status).toBe('Cancelled')
  })

  it('does not let customers cancel once the order is packed', async () => {
    const c = new Client()
    await add(c, 'pencil-case', 1)
    const { order, accessToken } = (await checkout(c)).body.data
    await Order.updateOne({ number: order.number }, { status: 'Packed' })
    expect((await c.post(`/api/orders/${order.number}/cancel?token=${accessToken}`)).status).toBe(403)
  })
})

describe('accounts', () => {
  const PW = 'Lovely2025'

  it('moves the guest bag into the account at sign-in', async () => {
    const c = new Client()
    const p = phone()
    await c.post('/api/auth/register', { name: 'Hiruni Perera', phone: p, password: PW })
    await c.post('/api/auth/logout')
    await add(c, 'cute-phone-charm', 2)
    await c.post('/api/cart/wishlist', { product: 'bunny-bag-charm' })
    await c.post('/api/auth/login', { identifier: p, password: PW })
    const cart = (await c.get<CartRes>('/api/cart')).body.data
    expect(cart.lines).toEqual([expect.objectContaining({ productId: 'cute-phone-charm', qty: 2 })])
    expect(cart.wishlist).toEqual(['bunny-bag-charm'])
  })

  it('saves the address, lists orders, and limits a coupon to one use per customer', async () => {
    const c = new Client()
    const p = phone()
    await c.post('/api/auth/register', { name: 'Nethmi Kumari', phone: p, password: PW })
    await add(c, 'claw-clip-multipack', 2)
    await c.post('/api/cart/coupon', { code: 'HELLOLOVE' }).then(async (r) => {
      // HELLOLOVE needs Rs. 2,000: top up first.
      if (r.status !== 200) { await add(c, 'kawaii-sticker-pack', 1); await c.post('/api/cart/coupon', { code: 'HELLOLOVE' }) }
    })
    const first = await checkout(c, details(p))
    expect(first.status).toBe(201)
    expect(first.body.data.order.discount).toBe(300)

    const me = await c.get<{ user: { addresses: { line: string; isDefault: boolean }[] } }>('/api/account/profile')
    expect(me.body.data.user.addresses).toEqual([expect.objectContaining({ line: ADDRESS.line, isDefault: true })])
    const list = await c.get<{ orders: { number: string }[]; total: number }>('/api/account/orders')
    expect(list.body.data.orders.map((o) => o.number)).toEqual([first.body.data.order.number])

    await add(c, 'claw-clip-multipack', 3)
    expect((await c.post('/api/cart/coupon', { code: 'HELLOLOVE' })).body.error.message).toMatch(/already used/)
  })

  it('manages profile and addresses, and keeps them private', async () => {
    expect((await new Client().get('/api/account/profile')).status).toBe(401)
    const c = new Client()
    const p = phone()
    await c.post('/api/auth/register', { name: 'Tharushi Silva', phone: p, password: PW })
    const upd = await c.call<{ user: { name: string; email: string } }>('PATCH', '/api/account/profile', { name: 'Tharushi S.', phone: p, email: 'tharu@example.com' })
    expect(upd.body.data.user).toMatchObject({ name: 'Tharushi S.', email: 'tharu@example.com' })
    const a1 = await c.post<{ user: { addresses: { _id: string; isDefault: boolean }[] } }>('/api/account/addresses', { label: 'Home', line: '18 Puttalam Road', city: 'Kurunegala', district: 'Kurunegala' })
    const a2 = await c.post<{ user: { addresses: { _id: string; isDefault: boolean }[] } }>('/api/account/addresses', { label: 'Office', line: '2 Main Street', city: 'Kurunegala', district: 'Kurunegala', isDefault: true })
    expect(a1.body.data.user.addresses[0].isDefault).toBe(true)
    expect(a2.body.data.user.addresses.map((a) => a.isDefault)).toEqual([false, true])
    const del = await c.call<{ user: { addresses: { isDefault: boolean }[] } }>('DELETE', `/api/account/addresses/${a2.body.data.user.addresses[1]._id}`)
    expect(del.body.data.user.addresses).toEqual([expect.objectContaining({ isDefault: true })])
    expect((await c.post('/api/account/addresses', { line: 'x', city: '', district: 'Mars' })).status).toBe(400)
  })

  it('never shows one customer another customer’s order', async () => {
    const a = new Client(), b = new Client()
    await a.post('/api/auth/register', { name: 'Customer A', phone: phone(), password: PW })
    await b.post('/api/auth/register', { name: 'Customer B', phone: phone(), password: PW })
    await add(a, 'pencil-case', 1)
    const { order } = (await checkout(a)).body.data
    expect((await b.get(`/api/orders/${order.number}`)).status).toBe(404)
    expect((await b.post(`/api/orders/${order.number}/cancel`)).status).toBe(404)
    expect((await a.get(`/api/orders/${order.number}`)).status).toBe(200)
  })
})
