import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { app } from '../server/app'
import { hashPassword } from '../server/lib/auth'
import { InventoryMovement } from '../server/models/InventoryMovement'
import { Order } from '../server/models/Order'
import { Product } from '../server/models/Product'
import { User } from '../server/models/User'
import { seedDatabase } from '../server/seed'
import { Client, phone } from './helpers'

type AP = { _id: string; id: string; name: string; sku: string; cost: number; price: number; status: string; stock: number; variants: { id: string; name: string; sku: string; stock: number }[]; totals: { received: number; sold: number; adjusted: number } }
type AO = { number: string; status: string; pay: string; total: number; cost: number; history: { status: string }[]; notes: { text: string }[]; tracking: { number: string } | null }

const admin = new Client()
const stockOf = async (slug: string) => (await Product.findOne({ slug }).lean())!.variants.reduce((t, v) => t + v.stock, 0)
const movesFor = async (slug: string) => InventoryMovement.find({ product: (await Product.findOne({ slug }).lean())!._id }).lean()

async function guestOrder(product: string, qty = 1, variant?: string) {
  const c = new Client()
  await c.post('/api/cart/items', { product, qty, variant })
  const res = await c.post<{ order: { number: string } }>('/api/checkout', { customer: { name: 'Guest Buyer', phone: phone() }, address: { line: '1 Lake Road', city: 'Kandy', district: 'Kandy' }, payment: 'cod' }, { 'idempotency-key': randomUUID() })
  expect(res.status).toBe(201)
  return res.body.data.order.number
}

beforeAll(async () => {
  await seedDatabase()
  await User.create({ name: 'Amaya', email: 'amaya@liyonsa.test', role: 'admin', passwordHash: await hashPassword('Admin2025ok') })
  expect((await admin.post('/api/auth/login', { identifier: 'amaya@liyonsa.test', password: 'Admin2025ok' })).status).toBe(200)
})

describe('access', () => {
  it('refuses guests and customers on every admin area', async () => {
    const customer = new Client()
    await customer.post('/api/auth/register', { name: 'Shopper', phone: phone(), password: 'Lovely2025' })
    for (const path of ['/api/admin/products', '/api/admin/orders', '/api/admin/categories', '/api/admin/inventory/movements', '/api/admin/suppliers', '/api/admin/purchases', '/api/admin/customers', '/api/admin/dashboard']) {
      expect((await new Client().get(path)).status, path).toBe(401)
      expect((await customer.get(path)).status, path).toBe(403)
    }
    expect((await customer.post('/api/admin/inventory/adjust', { product: 'satin-scrunchie', kind: 'count', qty: 999 })).status).toBe(403)
  })
})

describe('products', () => {
  it('lists every product with cost prices, unlike the shop', async () => {
    const res = await admin.get<{ products: AP[] }>('/api/admin/products')
    expect(res.body.data.products.length).toBeGreaterThanOrEqual(29)
    expect(res.body.data.products[0]).toHaveProperty('cost')
  })

  it('creates a product with options and logs opening stock', async () => {
    const res = await admin.post<{ product: AP }>('/api/admin/products', {
      name: 'Cloud Hair Clip', sku: 'HC-9001', category: 'hair-candy', costPrice: 180, price: 450, status: 'draft',
      variants: [{ name: 'Blush', sku: 'HC-9001-1', stock: 12 }, { name: 'Sky', sku: 'HC-9001-2', stock: 8 }],
    })
    expect(res.status).toBe(201)
    expect(res.body.data.product).toMatchObject({ id: 'cloud-hair-clip', stock: 20, status: 'draft', cost: 180 })
    const moves = await movesFor('cloud-hair-clip')
    expect(moves.map((m) => m.change).sort()).toEqual([12, 8].sort())
    // Drafts never reach the shop.
    expect((await new Client().get('/api/products/cloud-hair-clip')).status).toBe(404)
  })

  it('rejects bad product data', async () => {
    const res = await admin.post('/api/admin/products', { name: 'X', sku: 'bad sku!', category: 'nope', costPrice: -1, price: 0, originalPrice: 10, variants: [] })
    expect(res.status).toBe(400)
    expect(Object.keys(res.body.error.fields!)).toEqual(expect.arrayContaining(['name', 'sku', 'costPrice', 'price', 'variants']))
    const dupSku = await admin.post('/api/admin/products', { name: 'Another', sku: 'HC-9001', category: 'hair-candy', costPrice: 1, price: 2, variants: [{ name: 'Default', sku: 'HC-9001', stock: 0 }] })
    expect(dupSku.status).toBe(409)
  })

  it('logs stock changed in the editor, and removing an option with stock', async () => {
    const p = (await admin.get<{ product: AP }>('/api/admin/products/cloud-hair-clip')).body.data.product
    const res = await admin.call<{ product: AP }>('PUT', '/api/admin/products/cloud-hair-clip', {
      name: p.name, sku: p.sku, category: 'hair-candy', costPrice: 180, price: 490, status: 'published',
      variants: [{ id: p.variants[0].id, name: 'Blush', sku: 'HC-9001-1', stock: 15 }],
    })
    expect(res.status).toBe(200)
    expect(res.body.data.product).toMatchObject({ price: 490, stock: 15, status: 'published' })
    const changes = (await movesFor('cloud-hair-clip')).map((m) => m.change)
    expect(changes).toEqual(expect.arrayContaining([12, 8, 3, -8]))
    expect(changes.reduce((a, b) => a + b, 0)).toBe(15)
    expect((await new Client().get('/api/products/cloud-hair-clip')).status).toBe(200)
  })

  it('archives instead of deleting products that were sold', async () => {
    await guestOrder('cloud-hair-clip', 1, 'Blush')
    expect((await admin.call('DELETE', '/api/admin/products/cloud-hair-clip')).body.error.code).toBe('IN_USE')
    const arch = await admin.post<{ product: AP }>('/api/admin/products/cloud-hair-clip/status', { status: 'archived' })
    expect(arch.body.data.product.status).toBe('archived')
    expect((await new Client().get('/api/products/cloud-hair-clip')).status).toBe(404)
    // A never-sold product can be deleted.
    await admin.post('/api/admin/products', { name: 'Temp Thing', sku: 'TMP-1', category: 'hair-candy', costPrice: 1, price: 2, variants: [{ name: 'Default', sku: 'TMP-1', stock: 0 }] })
    expect((await admin.call('DELETE', '/api/admin/products/temp-thing')).status).toBe(200)
  })
})

describe('categories', () => {
  it('creates, reorders and protects categories that still have products', async () => {
    const res = await admin.post<{ category: { _id: string; id: string } }>('/api/admin/categories', { name: 'Room Glow', tagline: 'Little lights', image: 'https://example.com/a.jpg' })
    expect(res.status).toBe(201)
    expect((await admin.post('/api/admin/categories', { name: 'room glow', image: 'https://example.com/a.jpg' })).status).toBe(400)
    const list = (await admin.get<{ categories: { _id: string; id: string; products: number }[] }>('/api/admin/categories')).body.data.categories
    const ids = list.map((c) => c._id).reverse()
    await admin.post('/api/admin/categories/reorder', { ids })
    const after = (await admin.get<{ categories: { _id: string }[] }>('/api/admin/categories')).body.data.categories
    expect(after.map((c) => c._id)).toEqual(ids)
    const hair = list.find((c) => c.id === 'hair-candy')!
    expect((await admin.call('DELETE', `/api/admin/categories/${hair._id}`)).body.error.code).toBe('IN_USE')
    expect((await admin.call('DELETE', `/api/admin/categories/${res.body.data.category._id}`)).status).toBe(200)
  })
})

describe('uploads', () => {
  const upload = (bytes: Uint8Array, name: string, type: string) => {
    const form = new FormData()
    form.append('file', new File([bytes as Uint8Array<ArrayBuffer>], name, { type }))
    return app.request('/api/admin/uploads', { method: 'POST', body: form, headers: { cookie: [...admin.cookies].map(([k, v]) => `${k}=${v}`).join('; '), 'x-forwarded-for': admin.ip } })
  }
  const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 73, 72, 68, 82])

  it('accepts a real image and serves it back', async () => {
    const res = await upload(PNG, 'clip.png', 'image/png')
    expect(res.status).toBe(201)
    const { data } = await res.json() as { data: { url: string } }
    expect(data.url).toMatch(/^\/api\/uploads\/[a-z0-9]+-[a-f0-9]{16}\.png$/)
    const img = await app.request(data.url)
    expect(img.headers.get('content-type')).toBe('image/png')
  })

  it('rejects files that only pretend to be images, and oversized ones', async () => {
    expect((await upload(new TextEncoder().encode('<script>alert(1)</script>'), 'evil.png', 'image/png')).status).toBe(400)
    const big = new Uint8Array(6 * 1024 * 1024); big.set(PNG)
    expect((await upload(big, 'big.png', 'image/png')).status).toBe(400)
  })

  it('refuses path tricks when serving', async () => {
    expect((await app.request('/api/uploads/..%2F..%2Fpackage.json')).status).toBe(404)
  })
})

describe('orders', () => {
  it('moves an order through the flow; COD is paid on delivery', async () => {
    const n = await guestOrder('pastel-bracelet')
    for (const s of ['Confirmed', 'Processing', 'Packed', 'Dispatched']) expect((await admin.post(`/api/admin/orders/${n}/status`, { status: s })).status, s).toBe(200)
    await admin.post(`/api/admin/orders/${n}/tracking`, { courier: 'Koombiyo', number: 'KB123456' })
    const done = await admin.post<{ order: AO }>(`/api/admin/orders/${n}/status`, { status: 'Delivered' })
    expect(done.body.data.order).toMatchObject({ status: 'Delivered', pay: 'Paid', tracking: { number: 'KB123456' } })
    expect(done.body.data.order.history.map((h) => h.status)).toEqual(['Pending', 'Confirmed', 'Processing', 'Packed', 'Dispatched', 'Delivered'])
    expect(done.body.data.order.cost).toBeGreaterThan(0)
  })

  it('refuses impossible status changes', async () => {
    const n = await guestOrder('pastel-bracelet')
    await admin.post(`/api/admin/orders/${n}/status`, { status: 'Dispatched' })
    expect((await admin.post(`/api/admin/orders/${n}/status`, { status: 'Pending' })).status).toBe(409)
    expect((await admin.post(`/api/admin/orders/${n}/status`, { status: 'Cancelled' })).status).toBe(409)
  })

  it('cancelling puts stock back once', async () => {
    const before = await stockOf('heart-sticky-notes')
    const n = await guestOrder('heart-sticky-notes', 2)
    await admin.post(`/api/admin/orders/${n}/status`, { status: 'Confirmed' })
    const [a, b] = await Promise.all([admin.post(`/api/admin/orders/${n}/status`, { status: 'Cancelled' }), admin.post(`/api/admin/orders/${n}/status`, { status: 'Cancelled' })])
    expect([a.status, b.status].sort()).toEqual([200, 409])
    expect(await stockOf('heart-sticky-notes')).toBe(before)
  })

  it('a return puts stock back once, and only after dispatch', async () => {
    const before = await stockOf('kawaii-sticker-pack')
    const n = await guestOrder('kawaii-sticker-pack', 3)
    expect((await admin.post(`/api/admin/orders/${n}/status`, { status: 'Returned' })).status).toBe(409)
    await admin.post(`/api/admin/orders/${n}/status`, { status: 'Delivered' })
    expect(await stockOf('kawaii-sticker-pack')).toBe(before - 3)
    expect((await admin.post(`/api/admin/orders/${n}/status`, { status: 'Returned' })).status).toBe(200)
    expect((await admin.post(`/api/admin/orders/${n}/status`, { status: 'Returned' })).status).toBe(409)
    expect(await stockOf('kawaii-sticker-pack')).toBe(before)
    const o = await Order.findOne({ number: n }).lean()
    expect(await InventoryMovement.countDocuments({ 'ref.id': o!._id, type: 'return' })).toBe(1)
  })

  it('keeps internal notes and records payments', async () => {
    const n = await guestOrder('pastel-bracelet')
    await admin.post(`/api/admin/orders/${n}/notes`, { text: 'Gift wrap please' })
    const res = await admin.post<{ order: AO }>(`/api/admin/orders/${n}/payment`, { status: 'Paid', note: 'Bank transfer' })
    expect(res.body.data.order.pay).toBe('Paid')
    expect(res.body.data.order.notes.map((x) => x.text)).toEqual(['Gift wrap please', 'Payment marked Paid: Bank transfer'])
  })
})

describe('inventory', () => {
  it('adjusts stock with a ledger entry and never below zero', async () => {
    const before = await stockOf('pencil-case')
    const count = await admin.post<{ stock: number }>('/api/admin/inventory/adjust', { product: 'pencil-case', kind: 'count', qty: before + 5, reason: 'Monthly count' })
    expect(count.body.data.stock).toBe(before + 5)
    expect((await admin.post('/api/admin/inventory/adjust', { product: 'pencil-case', kind: 'damaged', qty: 10_000 })).status).toBe(409)
    expect((await admin.post('/api/admin/inventory/adjust', { product: 'pencil-case', kind: 'received', qty: 5 })).status).toBe(400)
    const p = await Product.findOne({ slug: 'satin-scrunchie' }).lean()
    expect((await admin.post('/api/admin/inventory/adjust', { product: 'satin-scrunchie', kind: 'damaged', qty: 1 })).body.error.fields).toHaveProperty('variant')
    const ok = await admin.post<{ stock: number }>('/api/admin/inventory/adjust', { product: 'satin-scrunchie', variant: String(p!.variants[1]._id), kind: 'damaged', qty: 1 })
    expect(ok.body.data.stock).toBe(p!.variants[1].stock - 1)
    const moves = (await admin.get<{ moves: { type: string; qty: number; product: string }[] }>('/api/admin/inventory/movements')).body.data.moves
    expect(moves[0]).toMatchObject({ product: 'satin-scrunchie', type: 'Damaged', qty: -1 })
  })
})

describe('suppliers and purchases', () => {
  let supplier = ''
  it('creates suppliers with unique names', async () => {
    const res = await admin.post<{ supplier: { id: string } }>('/api/admin/suppliers', { name: 'Pettah Fancy Wholesale', phone: '011 243 8890' })
    expect(res.status).toBe(201)
    supplier = res.body.data.supplier.id
    expect((await admin.post('/api/admin/suppliers', { name: 'pettah fancy wholesale', phone: '011 243 8890' })).status).toBe(400)
  })

  it('an ordered purchase changes nothing; receiving adds stock once and updates cost', async () => {
    const before = await stockOf('bunny-notebook')
    const res = await admin.post<{ purchase: { id: string; status: string } }>('/api/admin/purchases', {
      supplier, date: '2026-01-10', items: [{ product: 'bunny-notebook', qty: 20, cost: 240 }], shipping: 1000, other: 0,
    })
    expect(res.status).toBe(201)
    expect(res.body.data.purchase.status).toBe('Ordered')
    expect(await stockOf('bunny-notebook')).toBe(before)
    const po = res.body.data.purchase.id
    const [a, b] = await Promise.all([admin.post(`/api/admin/purchases/${po}/receive`), admin.post(`/api/admin/purchases/${po}/receive`)])
    expect([a.status, b.status].sort()).toEqual([200, 409])
    expect(await stockOf('bunny-notebook')).toBe(before + 20)
    expect((await Product.findOne({ slug: 'bunny-notebook' }).lean())!.costPrice).toBe(290) // 240 + 1,000/20
    expect((await admin.post(`/api/admin/purchases/${po}/cancel`)).status).toBe(409)
  })

  it('needs the option for products with options, and a real date', async () => {
    expect((await admin.post('/api/admin/purchases', { supplier, date: '2026-01-10', items: [{ product: 'satin-scrunchie', qty: 5, cost: 100 }] })).status).toBe(400)
    expect((await admin.post('/api/admin/purchases', { supplier, date: '2999-01-01', items: [{ product: 'bunny-notebook', qty: 5, cost: 100 }] })).status).toBe(400)
  })
})

describe('customers and dashboard', () => {
  it('merges guest orders with the account that has the same mobile', async () => {
    const p = phone()
    const c = new Client()
    await c.post('/api/cart/items', { product: 'pastel-bracelet', qty: 1 })
    await c.post('/api/checkout', { customer: { name: 'Kavindi R', phone: p }, address: { line: '9 Beach Road', city: 'Matara', district: 'Matara' }, payment: 'cod' }, { 'idempotency-key': randomUUID() })
    await new Client().post('/api/auth/register', { name: 'Kavindi Rathnayake', phone: p, password: 'Lovely2025' })
    const list = (await admin.get<{ customers: { id: string; phone: string; orders: number; registered: boolean }[] }>('/api/admin/customers')).body.data.customers
    const mine = list.filter((x) => x.phone === p)
    expect(mine).toEqual([expect.objectContaining({ registered: true, orders: 1 })])
    const detail = await admin.get<{ customer: { orders: unknown[]; stats: { spent: number } } }>(`/api/admin/customers/${mine[0].id}`)
    expect(detail.body.data.customer.orders).toHaveLength(1)
    const note = await admin.post(`/api/admin/customers/${p}/notes`, { text: 'Prefers WhatsApp' })
    expect(note.status).toBe(201)
  })

  it('reports live totals', async () => {
    const res = await admin.get<{ totals: { orders: number; pending: number; products: number; customers: number; sales: number }; series: unknown[]; activity: unknown[] }>('/api/admin/dashboard?range=7d')
    expect(res.body.data.totals.orders).toBeGreaterThan(0)
    expect(res.body.data.totals.sales).toBeGreaterThan(0)
    expect(res.body.data.series).toHaveLength(7)
    expect(res.body.data.activity.length).toBeGreaterThan(0)
  })
})
