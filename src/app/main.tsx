import React, { useEffect, useState, useSyncExternalStore } from 'react'
import ReactDOM from 'react-dom/client'
import '../qZfUHEsmfKmAiAAMFx3Ume.prototype/index.css'
import Storefront from '../qZfUHEsmfKmAiAAMFx3Ume.prototype'
import Admin from '../fhksaQeYvtDqdj1y9qdu3H.prototype'
import { loadCatalog } from '../shared/data/catalogClient'
import { createShop, type Shop } from '../shared/store'
import { ADMIN_PAGES, routeToUrl, urlToRoute } from './routes'
import { applySeo } from './seo'

/**
 * The real, routed LIYONSA app: one shop store shared by the storefront (/)
 * and the admin (/admin), kept in sync with the browser URL and history.
 * The catalogue is loaded from the API before the first render, so every
 * Magic Patterns screen shows live products without being rewritten.
 */
function makeShop() {
  return createShop(
    { route: urlToRoute(window.location) },
    {
      remote: true,
      onNavigate: (route) => {
        const url = routeToUrl(route)
        if (url !== window.location.pathname + window.location.search) window.history.pushState(null, '', url)
      },
    },
  )
}

function App({ shop }: { shop: Shop }) {
  const { route } = useSyncExternalStore(shop.subscribe, shop.getState, shop.getState)

  useEffect(() => {
    const onPop = () => shop.setRoute(urlToRoute(window.location))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [shop])

  // Canonicalise the address bar (e.g. /shop?filter=new → /new-arrivals) without adding history.
  useEffect(() => {
    const url = routeToUrl(route)
    if (url !== window.location.pathname + window.location.search) window.history.replaceState(null, '', url)
    applySeo(route)
  }, [route])

  return ADMIN_PAGES.has(route.page) ? <Admin shop={shop} /> : <Storefront shop={shop} />
}

/** Loads the catalogue, then starts the app. Shows a branded loading and retryable error state. */
function Boot() {
  const [state, setState] = useState<{ status: 'loading' } | { status: 'ready'; shop: Shop } | { status: 'error'; message: string }>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const ctl = new AbortController()
    setState({ status: 'loading' })
    const shop = makeShop()
    // Catalogue, then session + bag + store settings (the bag view needs product data).
    loadCatalog(ctl.signal)
      .then(() => shop.init())
      .then(() => setState({ status: 'ready', shop }))
      .catch((e: Error) => { if (!ctl.signal.aborted) setState({ status: 'error', message: e.message }) })
    return () => ctl.abort()
  }, [attempt])

  if (state.status === 'ready') return <App shop={state.shop} />
  return (
    <main className="grid min-h-screen place-items-center bg-cream px-6 text-center text-plum">
      <div className="max-w-sm">
        <p className={`font-display text-4xl font-semibold text-pink ${state.status === 'loading' ? 'animate-pulse' : ''}`}>LIYONSA ♡</p>
        {state.status === 'loading' ? (
          <p className="mt-3 text-sm text-plum-soft" role="status">Getting your little things ready…</p>
        ) : (
          <div role="alert">
            <h1 className="mt-4 font-display text-2xl font-semibold">The shop didn’t load</h1>
            <p className="mt-2 text-sm text-plum-soft">{state.message}</p>
            <button onClick={() => setAttempt((n) => n + 1)} className="mt-6 inline-flex h-12 items-center rounded-full bg-pink px-7 font-bold text-white transition-colors hover:bg-pink-deep">Try again</button>
          </div>
        )}
      </div>
    </main>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Boot />
  </React.StrictMode>,
)
