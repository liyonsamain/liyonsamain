import React, { createContext, useContext, useRef, useSyncExternalStore } from 'react'
import { findProduct, Product, products } from './data/catalog'
import { StockMove, stockMoves, today } from './admin/stock'
import { nextPurchaseId, Purchase, purchases, Supplier, suppliers } from './admin/purchasing'
import { Expense, expenses } from './admin/reports'
import { defaultContent, defaultSettings, Settings, SiteContent, Subscriber, subscribers } from './admin/content'
import { Coupon, couponDiscount, couponLabel, coupons as sampleCoupons, couponState, Customer, customers, Review, reviews } from './admin/people'

export type Params = Record<string, string | undefined>
export type Route = { page: string; params?: Params }
export type CartLine = { key: string; productId: string; variant?: string; qty: number }

export type ShopState = {
  route: Route
  cart: CartLine[]
  wishlist: string[]
  recent: string[]
  coupon: string | null
  notice: { id: number; text: string } | null
  lastOrder: Order | null
  /** Units on hand per product id. */
  stock: Record<string, number>
  /** Stock movement log, newest first. */
  moves: StockMove[]
  suppliers: Supplier[]
  /** Purchase orders, newest first. */
  purchases: Purchase[]
  customers: Customer[]
  coupons: Coupon[]
  reviews: Review[]
  /** Hand-recorded business expenses used by the profit report. */
  expenses: Expense[]
  content: SiteContent
  subscribers: Subscriber[]
  settings: Settings
}

export type Order = {
  number: string
  name: string
  phone: string
  address: string
  payment: string
  lines: CartLine[]
  coupon: string | null
}

type Listener = () => void

/** `onNavigate` lets the real app mirror in-app navigation into the browser URL. The Magic Patterns canvas doesn't pass it. */
export function createShop(initial?: Partial<ShopState>, options?: { onNavigate?: (route: Route) => void }) {
  let state: ShopState = {
    route: { page: 'home' },
    cart: [
      { key: 'satin-scrunchie|Pastel mix', productId: 'satin-scrunchie', variant: 'Pastel mix', qty: 2 },
      { key: 'mini-plush-keychain|', productId: 'mini-plush-keychain', qty: 1 },
      { key: 'gold-bow-earrings|', productId: 'gold-bow-earrings', qty: 1 },
    ],
    wishlist: ['ribbon-hair-bow', 'quilted-makeup-pouch', 'bunny-bag-charm', 'mini-travel-pouch'],
    recent: ['bunny-notebook', 'cute-phone-charm', 'heart-necklace', 'pink-mini-claw-clip'],
    coupon: null,
    notice: null,
    lastOrder: null,
    stock: Object.fromEntries(products.map((p) => [p.id, p.stock])),
    moves: stockMoves,
    suppliers,
    purchases,
    customers,
    coupons: sampleCoupons,
    reviews,
    expenses,
    content: defaultContent,
    subscribers,
    settings: defaultSettings,
    ...initial,
  }
  const listeners = new Set<Listener>()
  let toastTimer: ReturnType<typeof setTimeout> | undefined
  const set = (patch: Partial<ShopState>) => {
    state = { ...state, ...patch }
    listeners.forEach((l) => l())
  }
  const toast = (text: string) => {
    set({ notice: { id: Date.now(), text } })
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => set({ notice: null }), 2400)
  }
  /** Marks an ordered purchase as received and adds every line to stock with a "Received" movement. */
  const receivePurchase = (id: string) => {
    const po = state.purchases.find((p) => p.id === id)
    if (!po || po.status !== 'Ordered') return
    const date = today()
    const stock = { ...state.stock }
    const moves: StockMove[] = po.items.map((l, i) => {
      stock[l.product] = (stock[l.product] ?? 0) + l.qty
      return { id: `m${Date.now()}${i}`, date, product: l.product, type: 'Received', qty: l.qty, ref: po.id, by: 'Amaya' }
    })
    set({
      stock,
      moves: [...moves.reverse(), ...state.moves],
      purchases: state.purchases.map((p) => (p.id === id ? { ...p, status: 'Received', received: date } : p)),
    })
  }
  return {
    getState: () => state,
    subscribe: (l: Listener) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    navigate: (page: string, params?: Params) => {
      set({ route: { page, params } })
      if (page === 'product' && params?.id) {
        set({ recent: [params.id, ...state.recent.filter((r) => r !== params.id)].slice(0, 8) })
      }
      options?.onNavigate?.({ page, params })
    },
    /** Sets the route without notifying the router (used for browser back/forward). */
    setRoute: (route: Route) => set({ route }),
    addToCart: (productId: string, variant?: string, qty = 1) => {
      const key = `${productId}|${variant ?? ''}`
      const existing = state.cart.find((l) => l.key === key)
      set({
        cart: existing
          ? state.cart.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l))
          : [...state.cart, { key, productId, variant, qty }],
      })
      toast(`${findProduct(productId).name} added to your bag ♡`)
    },
    setQty: (key: string, qty: number) =>
      set({ cart: qty <= 0 ? state.cart.filter((l) => l.key !== key) : state.cart.map((l) => (l.key === key ? { ...l, qty } : l)) }),
    removeLine: (key: string) => set({ cart: state.cart.filter((l) => l.key !== key) }),
    clearCart: () => set({ cart: [], coupon: null }),
    toggleWishlist: (id: string) => {
      const has = state.wishlist.includes(id)
      set({ wishlist: has ? state.wishlist.filter((w) => w !== id) : [id, ...state.wishlist] })
      toast(has ? 'Removed from your wishlist' : 'Saved to your wishlist ♡')
    },
    applyCoupon: (code: string | null) => set({ coupon: code }),
    /** Records a stock movement and updates the on-hand count. Stock never goes below zero. */
    adjustStock: (m: Omit<StockMove, 'id' | 'date' | 'by'> & { by?: string }) => {
      const current = state.stock[m.product] ?? 0
      const qty = Math.max(m.qty, -current)
      const move: StockMove = { ...m, qty, id: `m${Date.now()}`, date: today(), by: m.by ?? 'Amaya' }
      set({ stock: { ...state.stock, [m.product]: current + qty }, moves: [move, ...state.moves] })
      return move
    },
    /** Creates a supplier when `id` is empty, otherwise updates it. Returns the id. */
    saveSupplier: (s: Omit<Supplier, 'id' | 'historic'> & { id?: string }) => {
      if (s.id) {
        set({ suppliers: state.suppliers.map((x) => (x.id === s.id ? { ...x, ...s, id: x.id } : x)) })
        return s.id
      }
      const id = `s${Date.now()}`
      set({ suppliers: [...state.suppliers, { ...s, id, historic: 0 }] })
      return id
    },
    /** Records a purchase order. With `receive`, its items are added to stock straight away. */
    recordPurchase: (p: Omit<Purchase, 'id' | 'status' | 'received'>, receive: boolean) => {
      const id = nextPurchaseId(state.purchases)
      set({ purchases: [{ ...p, id, status: 'Ordered' }, ...state.purchases] })
      if (receive) receivePurchase(id)
      return id
    },
    receivePurchase: (id: string) => receivePurchase(id),
    /** Admin list edits (customers, coupons, reviews): screens pass the whole updated list. */
    update: (patch: Partial<Pick<ShopState, 'customers' | 'coupons' | 'reviews' | 'expenses' | 'content' | 'subscribers' | 'settings'>>) => set(patch),
    cancelPurchase: (id: string) =>
      set({ purchases: state.purchases.map((p) => (p.id === id && p.status === 'Ordered' ? { ...p, status: 'Cancelled' } : p)) }),
    placeOrder: (o: Omit<Order, 'lines' | 'coupon' | 'number'>) => {
      const number = `LY-${10400 + Math.floor(Math.random() * 90)}`
      set({ lastOrder: { ...o, number, lines: state.cart, coupon: state.coupon }, cart: [], coupon: null })
      return number
    },
    toast,
  }
}

export type Shop = ReturnType<typeof createShop>

const ShopContext = createContext<Shop | null>(null)
const fallback = createShop()

export function ShopProvider({ shop, children }: { shop: Shop; children: React.ReactNode }) {
  return <ShopContext.Provider value={shop}>{children}</ShopContext.Provider>
}

export function useCreateShop(initial?: Partial<ShopState>) {
  const ref = useRef<Shop>()
  if (!ref.current) ref.current = createShop(initial)
  return ref.current
}

export function useShop() {
  const shop = useContext(ShopContext) ?? fallback
  const state = useSyncExternalStore(shop.subscribe, shop.getState, shop.getState)
  return { ...shop, ...state }
}

export const DELIVERY_FEE = 400
export const FREE_DELIVERY_OVER = 5000
/** Coupon labels by code, e.g. COUPONS.CUTE10.label === '10% off'. Built from the same list the admin manages. */
export const COUPONS: Record<string, { label: string }> = Object.fromEntries(sampleCoupons.map((c) => [c.code, { label: couponLabel(c) }]))

/**
 * Checks a code the way checkout does: it must exist, be active, not expired or used up,
 * and the subtotal must meet the minimum order.
 */
export function checkCoupon(code: string, subtotal: number, list: Coupon[] = sampleCoupons): { ok: true; coupon: Coupon } | { ok: false; error: string } {
  const c = list.find((x) => x.code === code.trim().toUpperCase())
  if (!c) return { ok: false, error: 'That code doesn’t look right. Check the spelling and try again.' }
  const s = couponState(c)
  if (s === 'Expired') return { ok: false, error: 'Sorry, this code has expired.' }
  if (s !== 'Active') return { ok: false, error: 'Sorry, this code isn’t available right now.' }
  if (subtotal < c.min) return { ok: false, error: `This code works on orders of Rs. ${c.min.toLocaleString('en-LK')} or more. Add Rs. ${(c.min - subtotal).toLocaleString('en-LK')} to use it.` }
  return { ok: true, coupon: c }
}

export function cartTotals(cart: CartLine[], coupon: string | null) {
  const lines = cart.map((l) => ({ ...l, product: findProduct(l.productId) as Product }))
  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0)
  const check = coupon ? checkCoupon(coupon, subtotal) : null
  // A coupon stops applying if the bag drops below its minimum; the cart shows why.
  const discount = check?.ok ? couponDiscount(check.coupon, subtotal) : 0
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_OVER ? 0 : DELIVERY_FEE
  const count = lines.reduce((s, l) => s + l.qty, 0)
  return { lines, subtotal, discount, delivery, total: subtotal - discount + delivery, count, couponError: check && !check.ok ? check.error : null }
}
