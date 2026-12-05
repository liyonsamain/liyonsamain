import { describe, expect, it } from 'vitest'
import { routeToUrl, urlToRoute } from '../src/app/routes'
import type { Route } from '../src/shared/store'

const at = (url: string) => { const u = new URL(url, 'http://x'); return urlToRoute({ pathname: u.pathname, search: u.search }) }

/** Every in-app route the screens navigate to, with the URL it should get. */
const CASES: [Route, string][] = [
  [{ page: 'home' }, '/'],
  [{ page: 'shop', params: { filter: 'all' } }, '/shop'],
  [{ page: 'shop', params: { filter: 'new' } }, '/new-arrivals'],
  [{ page: 'shop', params: { filter: 'best' } }, '/shop?filter=best'],
  [{ page: 'collection', params: { id: 'hair-candy' } }, '/collections/hair-candy'],
  [{ page: 'product', params: { id: 'satin-scrunchie' } }, '/products/satin-scrunchie'],
  [{ page: 'search', params: { q: 'claw clip' } }, '/search?q=claw+clip'],
  [{ page: 'cart' }, '/cart'],
  [{ page: 'checkout' }, '/checkout'],
  [{ page: 'wishlist' }, '/wishlist'],
  [{ page: 'confirmation', params: { order: 'LY-10428' } }, '/order-confirmation/LY-10428'],
  [{ page: 'auth', params: { mode: 'login' } }, '/login'],
  [{ page: 'auth', params: { mode: 'register' } }, '/register'],
  [{ page: 'auth', params: { mode: 'forgot' } }, '/forgot-password'],
  [{ page: 'account', params: { tab: 'dashboard' } }, '/account'],
  [{ page: 'account', params: { tab: 'orders' } }, '/account/orders'],
  [{ page: 'policy', params: { doc: 'returns' } }, '/policies/returns'],
  [{ page: 'about' }, '/about'],
  [{ page: 'dashboard' }, '/admin'],
  [{ page: 'orders' }, '/admin/orders'],
  [{ page: 'order', params: { id: 'LY-10433' } }, '/admin/orders/LY-10433'],
  [{ page: 'product-edit', params: { mode: 'add' } }, '/admin/products/new'],
  [{ page: 'product-edit', params: { mode: 'edit', id: 'ribbon-hair-bow' } }, '/admin/products/ribbon-hair-bow/edit'],
  [{ page: 'inventory', params: { tab: 'adjust', id: 'bunny-bag-charm' } }, '/admin/inventory?tab=adjust&id=bunny-bag-charm'],
  [{ page: 'purchases', params: { view: 'new', supplier: 's2' } }, '/admin/purchases/new?supplier=s2'],
  [{ page: 'purchases', params: { id: 'PO-0220' } }, '/admin/purchases/PO-0220'],
  [{ page: 'customers', params: { id: 'c1' } }, '/admin/customers/c1'],
  [{ page: 'settings', params: { tab: 'profile' } }, '/admin/settings?tab=profile'],
]

describe('URL routing', () => {
  it.each(CASES)('%o ⇄ %s', (route, url) => {
    expect(routeToUrl(route)).toBe(url)
    const back = at(url)
    expect(back.page).toBe(route.page)
    for (const [k, v] of Object.entries(route.params ?? {})) {
      // Default values are dropped from the URL and restored on the way back.
      expect(back.params?.[k] ?? (k === 'filter' ? 'all' : k === 'tab' ? 'dashboard' : undefined), `${url} ${k}`).toBe(v)
    }
  })

  it('sends unknown addresses to a safe page', () => {
    expect(at('/does-not-exist').page).toBe('home')
    expect(at('/admin/not-a-page').page).toBe('dashboard')
  })

  it('encodes unusual ids safely', () => {
    expect(routeToUrl({ page: 'product', params: { id: 'a/b c' } })).toBe('/products/a%2Fb%20c')
    expect(at('/products/a%2Fb%20c').params?.id).toBe('a/b c')
  })
})
