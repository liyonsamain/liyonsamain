import React from 'react'
import { renderToString } from 'react-dom/server'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { app } from '../server/app'
import { Product } from '../server/models/Product'
import { seedDatabase } from '../server/seed'
import { ADMIN_PAGES, urlToRoute } from '../src/app/routes'
import { loadCatalog } from '../src/shared/data/catalogClient'
import { products } from '../src/shared/data/catalog'
import { createShop } from '../src/shared/store'
import Storefront from '../src/qZfUHEsmfKmAiAAMFx3Ume.prototype'
import Admin from '../src/fhksaQeYvtDqdj1y9qdu3H.prototype'

/**
 * Smoke test without a browser: loads the catalogue through the real API,
 * then renders every page of the routed app to HTML. Catches crashes and
 * confirms screens show database content rather than the sample data.
 */
function render(url: string) {
  const u = new URL(url, 'http://localhost')
  const route = urlToRoute({ pathname: u.pathname, search: u.search })
  const shop = createShop({ route })
  return renderToString(ADMIN_PAGES.has(route.page) ? <Admin shop={shop} /> : <Storefront shop={shop} />)
}

beforeAll(async () => {
  await seedDatabase()
  // A database-only edit, to prove pages show live data and not the bundled sample.
  await Product.updateOne({ slug: 'satin-scrunchie' }, { name: 'Satin Scrunchie Trio (Live)' })
  vi.stubGlobal('fetch', (input: string, init?: RequestInit) => app.request(input, init))
  await loadCatalog()
  vi.unstubAllGlobals()
})

const STOREFRONT = [
  '/', '/shop', '/new-arrivals', '/shop?filter=best', '/collections/hair-candy', '/collections/giftie-corner', '/collections/nope',
  '/products/satin-scrunchie', '/products/mini-travel-pouch', '/products/does-not-exist', '/search?q=bunny', '/search',
  '/wishlist', '/cart', '/checkout', '/order-confirmation/LY-10428', '/login', '/register', '/forgot-password',
  '/account', '/account/orders', '/about', '/contact', '/faq', '/policies/delivery', '/policies/returns', '/policies/privacy', '/policies/terms',
]
const ADMIN = [
  '/admin', '/admin/orders', '/admin/orders/LY-10433', '/admin/products', '/admin/products/new', '/admin/products/satin-scrunchie/edit',
  '/admin/categories', '/admin/inventory', '/admin/inventory?tab=adjust', '/admin/inventory?tab=history', '/admin/suppliers',
  '/admin/purchases', '/admin/purchases/new', '/admin/purchases/PO-0220', '/admin/customers', '/admin/customers/c1',
  '/admin/discounts', '/admin/reviews', '/admin/reports', '/admin/reports?tab=products', '/admin/reports?tab=profit',
  '/admin/content', '/admin/content?tab=newsletter', '/admin/settings', '/admin/settings?tab=profile',
]

describe('every page renders', () => {
  it('loaded the live catalogue', () => {
    expect(products.find((p) => p.id === 'satin-scrunchie')?.name).toBe('Satin Scrunchie Trio (Live)')
    expect(products.every((p) => p.sku && p.variants?.length)).toBe(true)
  })

  it.each(STOREFRONT)('storefront %s', (url) => {
    const html = render(url)
    expect(html.length).toBeGreaterThan(1000)
    expect(html).toContain('LIYONSA')
  })

  it.each(ADMIN)('admin %s', (url) => {
    expect(render(url)).toContain('LIYONSA')
  })
})

describe('pages show database content', () => {
  it('product page uses the live name and price', () => {
    const html = render('/products/satin-scrunchie')
    expect(html).toContain('Satin Scrunchie Trio (Live)')
    expect(html).toContain('Rs. 390')
  })

  it('shop and collection listings include the live product', () => {
    expect(render('/collections/hair-candy')).toContain('Satin Scrunchie Trio (Live)')
  })

  it('shows "No reviews yet" instead of placeholder ratings', () => {
    const html = render('/products/satin-scrunchie')
    expect(html).toContain('No reviews yet')
    expect(html).not.toContain('Sample reviews shown')
  })

  it('shows a not-found page for unknown products and collections, not another product', () => {
    expect(render('/products/does-not-exist')).toContain('wandered off')
    expect(render('/collections/nope')).toContain('find that collection')
  })

  it('marks a sold-out product as such', () => {
    expect(render('/products/mini-travel-pouch')).toMatch(/Out of stock|Sold Out/)
  })
})
