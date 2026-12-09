import { beforeAll, describe, expect, it } from 'vitest'
import { products as sample } from '../src/shared/data/catalog'
import { Category } from '../server/models/Category'
import { Product } from '../server/models/Product'
import { seedDatabase } from '../server/seed'
import { Client } from './helpers'

type P = { id: string; collection: string; price: number; original?: number; stock: number; isNew: boolean; bestSeller: boolean; variants: { name: string; stock: number }[] }
type ListRes = { products: P[]; total: number; page: number; pages: number }

const api = new Client()

beforeAll(async () => {
  await seedDatabase()
  // Things customers must never see:
  const cat = await Category.findOne({ slug: 'hair-candy' }).lean()
  await Product.create({ name: 'Secret Draft', slug: 'secret-draft', sku: 'DRAFT-1', category: cat!._id, costPrice: 100, price: 500, variants: [{ name: 'Default', sku: 'DRAFT-1', stock: 5 }], status: 'draft' })
  await Product.create({ name: 'Old Archived', slug: 'old-archived', sku: 'ARCH-1', category: cat!._id, costPrice: 100, price: 500, variants: [{ name: 'Default', sku: 'ARCH-1', stock: 5 }], status: 'archived' })
  const hidden = await Category.create({ name: 'Hidden Shelf', slug: 'hidden-shelf', active: false })
  await Product.create({ name: 'Hidden Item', slug: 'hidden-item', sku: 'HID-1', category: hidden._id, costPrice: 100, price: 500, variants: [{ name: 'Default', sku: 'HID-1', stock: 5 }], status: 'published' })
})

describe('catalogue snapshot', () => {
  it('returns active collections and published products only', async () => {
    const res = await api.get<{ collections: { id: string }[]; products: P[] }>('/api/catalog')
    expect(res.status).toBe(200)
    expect(res.body.data.collections.map((c) => c.id)).toEqual(['hair-candy', 'study-bunny', 'charm-world', 'pretty-things', 'daily-cutie', 'giftie-corner'])
    const ids = res.body.data.products.map((p) => p.id)
    expect(ids).toHaveLength(sample.length)
    expect(ids).not.toContain('secret-draft')
    expect(ids).not.toContain('old-archived')
    expect(ids).not.toContain('hidden-item')
  })

  it('never exposes cost prices or internal fields', async () => {
    const res = await api.get('/api/catalog')
    const text = JSON.stringify(res.body)
    expect(text).not.toMatch(/costPrice|lowStockThreshold|"_id"|"status"/)
  })

  it('keeps the storefront product shape, with per-variant stock', async () => {
    const res = await api.get<{ products: P[] }>('/api/catalog')
    const scrunchie = res.body.data.products.find((p) => p.id === 'satin-scrunchie')!
    expect(scrunchie).toMatchObject({ collection: 'hair-candy', price: 390, stock: 40, colours: ['Pastel mix', 'Pinks', 'Neutrals'] })
    expect(scrunchie.variants.reduce((t, v) => t + v.stock, 0)).toBe(40)
  })

  it('is cacheable briefly, unlike private endpoints', async () => {
    expect((await api.get('/api/catalog')).headers.get('cache-control')).toMatch(/s-maxage=60/)
    expect((await api.get('/api/auth/me')).headers.get('cache-control')).toBe('no-store')
  })
})

describe('product listing', () => {
  const list = (qs: string) => api.get<ListRes>(`/api/products?${qs}`)

  it('filters by collection', async () => {
    const res = await list('category=study-bunny&limit=60')
    expect(res.body.data.total).toBe(sample.filter((p) => p.collection === 'study-bunny').length)
    expect(res.body.data.products.every((p) => p.collection === 'study-bunny')).toBe(true)
  })

  it('filters by price range and sorts by price', async () => {
    const res = await list('minPrice=500&maxPrice=1000&sort=price-asc&limit=60')
    const prices = res.body.data.products.map((p) => p.price)
    expect(prices.length).toBe(sample.filter((p) => p.price >= 500 && p.price <= 1000).length)
    expect(prices).toEqual([...prices].sort((a, b) => a - b))
  })

  it('filters by availability', async () => {
    const out = await list('availability=out&limit=60')
    expect(out.body.data.products.map((p) => p.id)).toEqual(sample.filter((p) => p.stock === 0).map((p) => p.id))
    const inStock = await list('availability=in&limit=60')
    expect(inStock.body.data.total).toBe(sample.filter((p) => p.stock > 0).length)
  })

  it('filters sale, new and best sellers', async () => {
    expect((await list('flags=sale&limit=60')).body.data.products.every((p) => p.original! > p.price)).toBe(true)
    expect((await list('flags=sale&limit=60')).body.data.total).toBe(sample.filter((p) => p.original).length)
    expect((await list('flags=new&limit=60')).body.data.products.every((p) => p.isNew)).toBe(true)
    expect((await list('flags=best&limit=60')).body.data.products.every((p) => p.bestSeller)).toBe(true)
  })

  it('paginates without overlap', async () => {
    const a = await list('limit=10&page=1&sort=newest')
    const b = await list('limit=10&page=2&sort=newest')
    expect(a.body.data).toMatchObject({ total: sample.length, pages: Math.ceil(sample.length / 10) })
    const overlap = a.body.data.products.filter((p) => b.body.data.products.some((q) => q.id === p.id))
    expect(overlap).toHaveLength(0)
  })

  it('searches by partial name, safely', async () => {
    const res = await list('q=scrunch')
    expect(res.body.data.products.map((p) => p.id)).toContain('satin-scrunchie')
    const weird = await list(`q=${encodeURIComponent('(.*')}`)
    expect(weird.status).toBe(200)
    expect(weird.body.data.total).toBe(0)
  })

  it('rejects invalid parameters with a 400', async () => {
    expect((await list('limit=1000')).status).toBe(400)
    expect((await list('sort=cheapest')).status).toBe(400)
    expect((await list('flags=free')).status).toBe(400)
  })

  it('cannot be tricked into showing unpublished products', async () => {
    const res = await list('q=Secret&category=hair-candy,hidden-shelf')
    expect(res.body.data.total).toBe(0)
  })
})

describe('product detail and search suggestions', () => {
  it('returns a published product with related items from its collection', async () => {
    const res = await api.get<{ product: P; related: P[] }>('/api/products/satin-scrunchie')
    expect(res.status).toBe(200)
    expect(res.body.data.product.id).toBe('satin-scrunchie')
    expect(res.body.data.related.length).toBeGreaterThan(0)
    expect(res.body.data.related.every((p) => p.collection === 'hair-candy' && p.id !== 'satin-scrunchie')).toBe(true)
  })

  it('404s for drafts, archived, hidden and unknown products', async () => {
    for (const slug of ['secret-draft', 'old-archived', 'hidden-item', 'no-such-thing']) {
      expect((await api.get(`/api/products/${slug}`)).status, slug).toBe(404)
    }
    expect((await api.get('/api/products/BAD%20SLUG!')).status).toBe(400)
  })

  it('suggests matching products', async () => {
    const res = await api.get<{ products: P[] }>('/api/search/suggest?q=bunny')
    expect(res.body.data.products.length).toBeGreaterThan(0)
    expect(res.body.data.products.length).toBeLessThanOrEqual(6)
  })

  it('returns a single collection or 404', async () => {
    expect((await api.get('/api/categories/charm-world')).status).toBe(200)
    expect((await api.get('/api/categories/hidden-shelf')).status).toBe(404)
  })
})

describe('SEO files', () => {
  it('lists every public page in the sitemap', async () => {
    const { app } = await import('../server/app')
    const res = await app.request('/api/sitemap.xml')
    const xml = await res.text()
    expect(res.headers.get('content-type')).toMatch(/xml/)
    expect(xml).toContain('/products/satin-scrunchie</loc>')
    expect(xml).toContain('/collections/hair-candy</loc>')
    expect(xml).not.toContain('secret-draft')
    expect(xml).not.toContain('hidden-item')
  })

  it('serves robots.txt with an absolute sitemap and private areas disallowed', async () => {
    const { app } = await import('../server/app')
    const txt = await (await app.request('/api/robots.txt')).text()
    expect(txt).toMatch(/^Sitemap: https?:\/\/.+\/sitemap\.xml$/m)
    expect(txt).toContain('Disallow: /admin')
    expect(txt).toContain('Disallow: /checkout')
  })
})
