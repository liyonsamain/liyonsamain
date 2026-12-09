import { collections, products } from '../shared/data/catalog'
import type { Route } from '../shared/store'
import { routeToUrl } from './routes'

const SITE = 'LIYONSA'
const DEFAULT_DESC = 'Cute, Korean-inspired accessories, stationery and gifts in Sri Lanka. Little things. Lovely feelings.'

const TITLES: Record<string, string> = {
  home: `${SITE} · Little things. Lovely feelings.`,
  search: `Search · ${SITE}`, wishlist: `Wishlist · ${SITE}`, cart: `Your bag · ${SITE}`, checkout: `Checkout · ${SITE}`,
  confirmation: `Order confirmed · ${SITE}`, account: `My account · ${SITE}`, about: `About us · ${SITE}`,
  contact: `Contact us · ${SITE}`, faq: `FAQs · ${SITE}`,
}

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el) }
  el.content = content
}

function setLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) { el = document.createElement('link'); el.rel = rel; document.head.appendChild(el) }
  el.href = href
}

/** Page title, description, canonical URL, Open Graph tags, and product structured data for the current route. */
export function applySeo(route: Route) {
  const p = route.params ?? {}
  let title = TITLES[route.page] ?? SITE
  let desc = DEFAULT_DESC
  let image = ''
  let noindex = ['cart', 'checkout', 'confirmation', 'account', 'auth', 'search', 'wishlist'].includes(route.page)
  let jsonLd: object | null = null

  if (route.page === 'product') {
    const prod = products.find((x) => x.id === p.id)
    if (prod) {
      title = prod.seoTitle || `${prod.name} · ${SITE}`
      desc = prod.seoDescription || prod.blurb || desc
      image = prod.image
      jsonLd = {
        '@context': 'https://schema.org', '@type': 'Product', name: prod.name, image: prod.gallery, description: prod.blurb, sku: prod.sku ?? prod.id,
        brand: { '@type': 'Brand', name: SITE },
        offers: { '@type': 'Offer', priceCurrency: 'LKR', price: prod.price, availability: `https://schema.org/${prod.stock > 0 ? 'InStock' : 'OutOfStock'}`, url: location.origin + routeToUrl(route) },
        ...(prod.reviews > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: prod.rating, reviewCount: prod.reviews } } : {}),
      }
    } else { title = `Product not found · ${SITE}`; noindex = true }
  } else if (route.page === 'collection') {
    const c = collections.find((x) => x.id === p.id)
    if (c) { title = c.seoTitle || `${c.name} · ${SITE}`; desc = c.seoDescription || c.tagline || desc; image = c.image }
  } else if (route.page === 'shop') {
    title = p.filter === 'new' ? `New Arrivals · ${SITE}` : `Shop All · ${SITE}`
  } else if (route.page === 'policy') {
    title = `${({ delivery: 'Delivery Information', returns: 'Returns and Refunds', privacy: 'Privacy Policy', terms: 'Terms and Conditions' } as Record<string, string>)[p.doc ?? ''] ?? 'Policies'} · ${SITE}`
  } else if (route.page === 'auth') {
    title = `${p.mode === 'register' ? 'Create account' : p.mode === 'forgot' ? 'Reset password' : 'Sign in'} · ${SITE}`
  } else if (route.page !== 'home' && !TITLES[route.page]) {
    title = `Admin · ${SITE}`; noindex = true
  }

  document.title = title
  setMeta('name', 'description', desc)
  setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow')
  setMeta('property', 'og:title', title)
  setMeta('property', 'og:description', desc)
  setMeta('property', 'og:url', location.origin + routeToUrl(route))
  setMeta('property', 'og:type', route.page === 'product' ? 'product' : 'website')
  if (image) setMeta('property', 'og:image', image)
  setLink('canonical', location.origin + routeToUrl({ page: route.page, params: Object.fromEntries(Object.entries(p).filter(([k]) => !['q', 'tab'].includes(k))) }))

  let ld = document.getElementById('ld-json')
  if (jsonLd) {
    if (!ld) { ld = document.createElement('script'); ld.id = 'ld-json'; (ld as HTMLScriptElement).type = 'application/ld+json'; document.head.appendChild(ld) }
    ld.textContent = JSON.stringify(jsonLd)
  } else ld?.remove()
}
