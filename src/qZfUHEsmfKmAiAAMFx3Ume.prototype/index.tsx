import React, { useEffect, useSyncExternalStore } from 'react'

import Home from '../xf16gSsEFqh348JdrSM59L.frame'
import ShopAll from '../qECdvbPRzkWvj9aJNNGXvf.frame'
import Collection from '../awsuupLJnA38ibsgFQmsXx.frame'
import ProductDetails from '../u2HDWgo3nxdUTqokM5xG4o.frame'
import Search from '../ju9tvjAjU5dHrBRt4XTxFj.frame'
import Wishlist from '../bY4oV9NcG5fHSVoYfaBYDq.frame'
import Cart from '../bLdXSkzA4JCpU4rbvkwvWn.frame'
import Checkout from '../qeZB8X9bcGtvV5o3jMNmuX.frame'
import OrderConfirmation from '../uG4HQXGGBeb2vcYhrj4rdK.frame'
import SignIn from '../a8c7HddMLXKfUJup45msYM.frame'
import MyAccount from '../smsTYhVJRhSJ1WRY92pGt5.frame'
import About from '../nM8nHGXjf9PQ9UNE69hWb1.frame'
import Contact from '../kmmDSDCWtbg9ZJQ9qugexe.frame'
import FAQ from '../kZgnBCELq5aVtXaJxsNVoc.frame'
import PolicyPage from '../n5PQU2sXuhgmDEkBPv3fYo.frame'

import { type Shop, ShopProvider, useCreateShop } from '../shared/store'

const FRAME_TO_PAGE: Record<string, string> = {
  xf16gSsEFqh348JdrSM59L: 'home',
  qECdvbPRzkWvj9aJNNGXvf: 'shop',
  awsuupLJnA38ibsgFQmsXx: 'collection',
  u2HDWgo3nxdUTqokM5xG4o: 'product',
  ju9tvjAjU5dHrBRt4XTxFj: 'search',
  bY4oV9NcG5fHSVoYfaBYDq: 'wishlist',
  bLdXSkzA4JCpU4rbvkwvWn: 'cart',
  qeZB8X9bcGtvV5o3jMNmuX: 'checkout',
  uG4HQXGGBeb2vcYhrj4rdK: 'confirmation',
  a8c7HddMLXKfUJup45msYM: 'auth',
  smsTYhVJRhSJ1WRY92pGt5: 'account',
  nM8nHGXjf9PQ9UNE69hWb1: 'about',
  kmmDSDCWtbg9ZJQ9qugexe: 'contact',
  kZgnBCELq5aVtXaJxsNVoc: 'faq',
  n5PQU2sXuhgmDEkBPv3fYo: 'policy',
}

/** The size every frame draws at, unless one exports its own. */
export const viewport = 'web'

export const args = {
  bag: 'filled',
  signedIn: true,
}

export const argTypes = {
  bag: { control: 'radio', options: ['filled', 'empty'] },
  signedIn: { control: 'boolean' },
}

export const folders = [
  { id: 'browse', name: 'Browse', frames: ['xf16gSsEFqh348JdrSM59L', 'qECdvbPRzkWvj9aJNNGXvf', 'awsuupLJnA38ibsgFQmsXx', 'u2HDWgo3nxdUTqokM5xG4o', 'ju9tvjAjU5dHrBRt4XTxFj', 'bY4oV9NcG5fHSVoYfaBYDq'] },
  { id: 'checkout', name: 'Checkout', frames: ['bLdXSkzA4JCpU4rbvkwvWn', 'qeZB8X9bcGtvV5o3jMNmuX', 'uG4HQXGGBeb2vcYhrj4rdK'] },
  { id: 'account', name: 'Account', frames: ['a8c7HddMLXKfUJup45msYM', 'smsTYhVJRhSJ1WRY92pGt5'] },
  { id: 'info', name: 'Information', frames: ['nM8nHGXjf9PQ9UNE69hWb1', 'kmmDSDCWtbg9ZJQ9qugexe', 'kZgnBCELq5aVtXaJxsNVoc', 'n5PQU2sXuhgmDEkBPv3fYo'] },
]

type Props = Partial<typeof args> & { start?: string; shop?: Shop }

export default function Storefront(props: Props) {
  const { bag, signedIn, start } = { ...args, ...props }
  const own = useCreateShop({
    route: { page: (start && FRAME_TO_PAGE[start]) || 'home' },
    ...(bag === 'empty' ? { cart: [] } : {}),
  })
  // The routed app (src/app) passes one shared, URL-aware shop; the canvas uses its own.
  const shop = props.shop ?? own
  const { route, user } = useSyncExternalStore(shop.subscribe, shop.getState, shop.getState)
  // Routed app: real session. Canvas: the `signedIn` control.
  const isSignedIn = shop.remote ? !!user : signedIn

  useEffect(() => {
    if (bag === 'empty') shop.clearCart()
  }, [bag, shop])

  useEffect(() => {
    window.scrollTo({ top: 0 })
    document.getElementById('root')?.scrollTo?.({ top: 0 })
  }, [route])

  const p = route.params ?? {}
  let screen: React.ReactNode
  switch (route.page) {
    case 'shop': screen = <ShopAll filter={p.filter ?? 'all'} />; break
    case 'collection': screen = <Collection collection={p.id ?? 'hair-candy'} />; break
    case 'product': screen = <ProductDetails productId={p.id ?? 'pink-mini-claw-clip'} />; break
    case 'search': screen = <Search query={p.q ?? ''} />; break
    case 'wishlist': screen = <Wishlist />; break
    case 'cart': screen = <Cart />; break
    case 'checkout': screen = <Checkout />; break
    case 'confirmation': screen = <OrderConfirmation orderNumber={p.order ?? 'LY-10428'} customerName={p.name ?? 'Sanduni Perera'} paymentMethod={p.payment ?? 'Cash on Delivery'} />; break
    case 'auth': screen = <SignIn mode={p.mode ?? 'login'} resetToken={p.token} next={p.next} />; break
    // Guests can still track an order (number + mobile); everything else in the account needs a sign-in.
    case 'account': screen = isSignedIn || p.tab === 'tracking' ? <MyAccount tab={p.tab ?? 'dashboard'} order={p.order} guest={!isSignedIn} /> : <SignIn mode="login" next="account" />; break
    case 'about': screen = <About />; break
    case 'contact': screen = <Contact />; break
    case 'faq': screen = <FAQ />; break
    case 'policy': screen = <PolicyPage doc={p.doc ?? 'delivery'} />; break
    default: screen = <Home />
  }

  return <ShopProvider shop={shop}>{screen}</ShopProvider>
}
