import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv, type Plugin } from 'vite'

const root = dirname(fileURLToPath(import.meta.url))

/**
 * Serves the API (server/app.ts) from the Vite dev server, so `npm run dev` runs
 * the storefront, admin and API together. In production, Vercel runs api/[[...route]].ts.
 */
function liyonsaApi(): Plugin {
  return {
    name: 'liyonsa-api',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv(server.config.mode, root, '')
      for (const [k, v] of Object.entries(env)) process.env[k] ??= v
      server.middlewares.use(async (req, res, next) => {
        // Same rewrites as vercel.json.
        if (req.url === '/sitemap.xml' || req.url === '/robots.txt') req.url = `/api${req.url}`
        if (!req.url?.startsWith('/api/') && req.url !== '/api') return next()
        try {
          const [{ app }, { getRequestListener }] = await Promise.all([
            server.ssrLoadModule('/server/app.ts') as Promise<typeof import('./server/app')>,
            import('@hono/node-server'),
          ])
          await getRequestListener(app.fetch)(req, res)
        } catch (err) {
          next(err)
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), liyonsaApi()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        "pages-index": resolve(root, 'pages/index.html'),
        "about": resolve(root, 'pages/about/index.html'),
        "admin": resolve(root, 'pages/admin/index.html'),
        "cart": resolve(root, 'pages/cart/index.html'),
        "categories": resolve(root, 'pages/categories/index.html'),
        "checkout": resolve(root, 'pages/checkout/index.html'),
        "collection": resolve(root, 'pages/collection/index.html'),
        "contact": resolve(root, 'pages/contact/index.html'),
        "customers": resolve(root, 'pages/customers/index.html'),
        "dashboard": resolve(root, 'pages/dashboard/index.html'),
        "discounts": resolve(root, 'pages/discounts/index.html'),
        "faq": resolve(root, 'pages/faq/index.html'),
        "home": resolve(root, 'pages/home/index.html'),
        "inventory": resolve(root, 'pages/inventory/index.html'),
        "my-account": resolve(root, 'pages/my-account/index.html'),
        "order-confirmation": resolve(root, 'pages/order-confirmation/index.html'),
        "order-details": resolve(root, 'pages/order-details/index.html'),
        "orders": resolve(root, 'pages/orders/index.html'),
        "policy-page": resolve(root, 'pages/policy-page/index.html'),
        "product-details": resolve(root, 'pages/product-details/index.html'),
        "product-editor": resolve(root, 'pages/product-editor/index.html'),
        "products": resolve(root, 'pages/products/index.html'),
        "purchases": resolve(root, 'pages/purchases/index.html'),
        "reports": resolve(root, 'pages/reports/index.html'),
        "reviews": resolve(root, 'pages/reviews/index.html'),
        "search": resolve(root, 'pages/search/index.html'),
        "settings": resolve(root, 'pages/settings/index.html'),
        "shop-all": resolve(root, 'pages/shop-all/index.html'),
        "sign-in": resolve(root, 'pages/sign-in/index.html'),
        "storefront": resolve(root, 'pages/storefront/index.html'),
        "suppliers": resolve(root, 'pages/suppliers/index.html'),
        "website-content": resolve(root, 'pages/website-content/index.html'),
        "wishlist": resolve(root, 'pages/wishlist/index.html'),
      },
    },
  },
})
