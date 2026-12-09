import type { Params, Route } from '../shared/store'

/**
 * Maps the in-app routes the Magic Patterns screens already use
 * (`shop.navigate('product', { id })`) to real, shareable URLs and back.
 */

export const ADMIN_PAGES = new Set(['dashboard', 'orders', 'order', 'products', 'product-edit', 'categories', 'inventory', 'suppliers', 'purchases', 'customers', 'discounts', 'reviews', 'reports', 'content', 'settings'])

const STATIC: Record<string, string> = {
  home: '/', wishlist: '/wishlist', cart: '/cart', checkout: '/checkout', about: '/about', contact: '/contact', faq: '/faq',
  dashboard: '/admin', orders: '/admin/orders', products: '/admin/products', categories: '/admin/categories', inventory: '/admin/inventory',
  suppliers: '/admin/suppliers', purchases: '/admin/purchases', customers: '/admin/customers', discounts: '/admin/discounts',
  reviews: '/admin/reviews', reports: '/admin/reports', content: '/admin/content', settings: '/admin/settings',
}
const AUTH_PATH: Record<string, string> = { login: '/login', register: '/register', forgot: '/forgot-password', reset: '/reset-password' }

function withQuery(path: string, params: Params | undefined, used: string[]) {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params ?? {})) if (v !== undefined && v !== '' && !used.includes(k)) q.set(k, v)
  const s = q.toString()
  return s ? `${path}?${s}` : path
}

const enc = encodeURIComponent

export function routeToUrl({ page, params: p = {} }: Route): string {
  switch (page) {
    case 'shop': return p.filter === 'new' ? withQuery('/new-arrivals', p, ['filter']) : withQuery('/shop', p, p.filter === 'all' ? ['filter'] : [])
    case 'collection': return withQuery(`/collections/${enc(p.id ?? '')}`, p, ['id'])
    case 'product': return withQuery(`/products/${enc(p.id ?? '')}`, p, ['id'])
    case 'search': return withQuery('/search', p, [])
    case 'confirmation': return withQuery(`/order-confirmation/${enc(p.order ?? '')}`, p, ['order'])
    case 'auth': return withQuery(AUTH_PATH[p.mode ?? 'login'] ?? '/login', p, ['mode'])
    case 'account': return withQuery(p.tab && p.tab !== 'dashboard' ? `/account/${enc(p.tab)}` : '/account', p, ['tab'])
    case 'policy': return withQuery(`/policies/${enc(p.doc ?? 'delivery')}`, p, ['doc'])
    case 'order': return withQuery(`/admin/orders/${enc(p.id ?? '')}`, p, ['id'])
    case 'product-edit': return p.mode === 'add' || !p.id ? withQuery('/admin/products/new', p, ['mode', 'id']) : withQuery(`/admin/products/${enc(p.id)}/edit`, p, ['mode', 'id'])
    case 'purchases':
      if (p.view === 'new') return withQuery('/admin/purchases/new', p, ['view'])
      if (p.id) return withQuery(`/admin/purchases/${enc(p.id)}`, p, ['id', 'view'])
      return withQuery('/admin/purchases', p, ['view'])
    case 'customers': return withQuery(p.id ? `/admin/customers/${enc(p.id)}` : '/admin/customers', p, ['id'])
    default: return withQuery(STATIC[page] ?? '/', p, [])
  }
}

export function urlToRoute(loc: { pathname: string; search: string }): Route {
  const parts = loc.pathname.replace(/\/+$/, '').split('/').filter(Boolean).map(decodeURIComponent)
  const params: Params = Object.fromEntries(new URLSearchParams(loc.search))
  const r = (page: string, extra: Params = {}): Route => ({ page, params: { ...params, ...extra } })
  const [a, b, c] = parts

  if (a === 'admin') {
    if (!b) return r('dashboard')
    if (b === 'orders' && c) return r('order', { id: c })
    if (b === 'products' && c === 'new') return r('product-edit', { mode: 'add' })
    if (b === 'products' && c && parts[3] === 'edit') return r('product-edit', { mode: 'edit', id: c })
    if (b === 'purchases' && c === 'new') return r('purchases', { view: 'new' })
    if (b === 'purchases' && c) return r('purchases', { id: c })
    if (b === 'customers' && c) return r('customers', { id: c })
    return ADMIN_PAGES.has(b) ? r(b) : r('dashboard')
  }
  switch (a) {
    case undefined: return r('home')
    case 'shop': return r('shop', { filter: params.filter ?? 'all' })
    case 'new-arrivals': return r('shop', { filter: 'new' })
    case 'collections': return b ? r('collection', { id: b }) : r('shop', { filter: 'all' })
    case 'products': return b ? r('product', { id: b }) : r('shop', { filter: 'all' })
    case 'search': return r('search')
    case 'order-confirmation': return r('confirmation', { order: b })
    case 'login': return r('auth', { mode: 'login' })
    case 'register': return r('auth', { mode: 'register' })
    case 'forgot-password': return r('auth', { mode: 'forgot' })
    case 'reset-password': return r('auth', { mode: 'reset' })
    case 'account': return r('account', { tab: b ?? 'dashboard' })
    case 'policies': return r('policy', { doc: b ?? 'delivery' })
    case 'wishlist': case 'cart': case 'checkout': case 'about': case 'contact': case 'faq': return r(a)
    default: return r('home')
  }
}
