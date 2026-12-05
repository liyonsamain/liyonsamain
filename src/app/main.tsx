import React, { useEffect, useSyncExternalStore } from 'react'
import ReactDOM from 'react-dom/client'
import '../qZfUHEsmfKmAiAAMFx3Ume.prototype/index.css'
import Storefront from '../qZfUHEsmfKmAiAAMFx3Ume.prototype'
import Admin from '../fhksaQeYvtDqdj1y9qdu3H.prototype'
import { createShop } from '../shared/store'
import { ADMIN_PAGES, routeToUrl, urlToRoute } from './routes'

/**
 * The real, routed LIYONSA app: one shop store shared by the storefront (/)
 * and the admin (/admin), kept in sync with the browser URL and history.
 * The Magic Patterns screens are reused unchanged; only navigation is wired to the URL.
 */
const shop = createShop(
  { route: urlToRoute(window.location) },
  {
    onNavigate: (route) => {
      const url = routeToUrl(route)
      if (url !== window.location.pathname + window.location.search) window.history.pushState(null, '', url)
    },
  },
)

function App() {
  const { route } = useSyncExternalStore(shop.subscribe, shop.getState, shop.getState)

  useEffect(() => {
    const onPop = () => shop.setRoute(urlToRoute(window.location))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // Canonicalise the address bar (e.g. /shop?filter=new → /new-arrivals) without adding history.
  useEffect(() => {
    const url = routeToUrl(route)
    if (url !== window.location.pathname + window.location.search) window.history.replaceState(null, '', url)
  }, [route])

  const admin = ADMIN_PAGES.has(route.page)
  useEffect(() => {
    document.title = admin ? 'LIYONSA Admin' : 'LIYONSA · Little things. Lovely feelings.'
  }, [admin])

  return admin ? <Admin shop={shop} /> : <Storefront shop={shop} />
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
