import { Hono } from 'hono'
import { appUrl } from '../env'
import type { AppEnv } from '../lib/auth'
import { catalogSnapshot } from '../services/catalog'

/** sitemap.xml (served at /sitemap.xml through a rewrite) listing every public page. */
export const seo = new Hono<AppEnv>()

const STATIC_PAGES = ['/', '/shop', '/new-arrivals', '/about', '/contact', '/faq', '/policies/delivery', '/policies/returns', '/policies/privacy', '/policies/terms']
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

seo.get('/robots.txt', (c) => {
  c.header('Content-Type', 'text/plain; charset=utf-8')
  c.header('Cache-Control', 'public, max-age=3600')
  return c.body(['User-agent: *', 'Allow: /', ...['/admin', '/account', '/cart', '/checkout', '/api/', '/pages/'].map((p) => `Disallow: ${p}`), '', `Sitemap: ${appUrl()}/sitemap.xml`, ''].join('\n'))
})

seo.get('/sitemap.xml', async (c) => {
  const base = appUrl()
  const { collections, products } = await catalogSnapshot()
  const urls = [
    ...STATIC_PAGES,
    ...collections.map((x) => `/collections/${encodeURIComponent(x.id)}`),
    ...products.map((p) => `/products/${encodeURIComponent(p.id)}`),
  ]
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${esc(base + u)}</loc></url>`).join('\n')}\n</urlset>\n`
  c.header('Content-Type', 'application/xml; charset=utf-8')
  c.header('Cache-Control', 'public, max-age=300, s-maxage=3600')
  return c.body(xml)
})
