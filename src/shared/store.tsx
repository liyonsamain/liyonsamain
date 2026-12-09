import React, { createContext, useContext, useRef, useSyncExternalStore } from 'react'
import { findProduct, Product, products } from './data/catalog'
import { StockMove, stockMoves, today } from './admin/stock'
import { nextPurchaseId, Purchase, purchases, Supplier, suppliers } from './admin/purchasing'
import { Expense, expenses } from './admin/reports'
import { defaultContent, defaultSettings, Settings, SiteContent, Subscriber, subscribers } from './admin/content'
import { api, ApiError, orderTokens, type ApiCart, type ApiOrder, type ApiStore, type ApiUser } from './api'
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
  /* Live shopping state (routed app). In the Magic Patterns canvas these stay empty. */
  /** Signed-in customer, or null for a guest. */
  user: ApiUser | null
  /** Server-calculated totals for the bag; null in the canvas (local totals are used). */
  quote: ApiCart['quote'] | null
  /** Server details per bag line (price, stock left, problems). */
  cartLines: ApiCart['lines']
  couponLabel: string | null
  /** Public store settings: delivery charges and payment options. */
  store: ApiStore | null
}

/** A placed order, as the confirmation and account pages show it. */
export type Order = ApiOrder

export type CheckoutInput = {
  customer: { name: string; phone: string; email?: string }
  address: { line: string; city: string; district: string; notes?: string }
  payment: 'cod' | 'online'
  saveAddress?: boolean
}

type Listener = () => void
type CouponResult = { ok: true } | { ok: false; error: string }

const RECENT_KEY = 'ly_recent'
const readRecent = (): string[] => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') } catch { return [] } }
const saveRecent = (ids: string[]) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify(ids)) } catch { /* storage unavailable */ } }

/**
 * `onNavigate` lets the real app mirror in-app navigation into the browser URL.
 * `remote` makes bag, wishlist, coupons, checkout and accounts use the API instead of memory.
 * The Magic Patterns canvas passes neither and keeps its in-memory sample behaviour.
 */
export function createShop(initial?: Partial<ShopState>, options?: { onNavigate?: (route: Route) => void; remote?: boolean }) {
  const remote = !!options?.remote
  let state: ShopState = {
    route: { page: 'home' },
    cart: remote ? [] : [
      { key: 'satin-scrunchie|Pastel mix', productId: 'satin-scrunchie', variant: 'Pastel mix', qty: 2 },
      { key: 'mini-plush-keychain|', productId: 'mini-plush-keychain', qty: 1 },
      { key: 'gold-bow-earrings|', productId: 'gold-bow-earrings', qty: 1 },
    ],
    wishlist: remote ? [] : ['ribbon-hair-bow', 'quilted-makeup-pouch', 'bunny-bag-charm', 'mini-travel-pouch'],
    recent: remote ? readRecent() : ['bunny-notebook', 'cute-phone-charm', 'heart-necklace', 'pink-mini-claw-clip'],
    user: null,
    quote: null,
    cartLines: [],
    couponLabel: null,
    store: null,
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
  /** Replaces bag, wishlist, coupon and totals with what the server returned. */
  const applyCart = (v: ApiCart) => set({
    cart: v.lines.map((l) => ({ key: l.key, productId: l.productId, variant: l.variant, qty: l.qty })),
    cartLines: v.lines,
    wishlist: v.wishlist,
    coupon: v.coupon?.code ?? null,
    couponLabel: v.coupon?.label || null,
    quote: v.quote,
  })
  /** Runs an API call, showing its error as a toast. Returns undefined on failure. */
  const attempt = async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
    try { return await fn() } catch (e) { toast(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.'); return undefined }
  }
  const lineRef = (key: string) => {
    const l = state.cart.find((x) => x.key === key)
    return l ? { product: l.productId, variant: l.variant } : null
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
        if (remote) saveRecent(state.recent)
      }
      options?.onNavigate?.({ page, params })
    },
    /** Sets the route without notifying the router (used for browser back/forward). */
    setRoute: (route: Route) => set({ route }),
    /** Loads the signed-in user, bag and store settings (routed app start-up). */
    init: async () => {
      if (!remote) return
      const [me, cart, store] = await Promise.all([
        api<{ user: ApiUser | null }>('GET', '/auth/me'),
        api<ApiCart>('GET', '/cart'),
        api<ApiStore>('GET', '/store'),
      ])
      set({ user: me.user, store })
      applyCart(cart)
    },
    addToCart: async (productId: string, variant?: string, qty = 1) => {
      if (remote) {
        const v = await attempt(() => api<ApiCart>('POST', '/cart/items', { product: productId, variant, qty }))
        if (!v) return
        applyCart(v)
        toast(v.notice ?? `${findProduct(productId).name} added to your bag ♡`)
        return
      }
      const key = `${productId}|${variant ?? ''}`
      const existing = state.cart.find((l) => l.key === key)
      set({
        cart: existing
          ? state.cart.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l))
          : [...state.cart, { key, productId, variant, qty }],
      })
      toast(`${findProduct(productId).name} added to your bag ♡`)
    },
    setQty: async (key: string, qty: number) => {
      if (remote) {
        const ref = lineRef(key)
        if (!ref) return
        const v = await attempt(() => api<ApiCart>('PATCH', '/cart/items', { ...ref, qty: Math.max(0, qty) }))
        if (v) { applyCart(v); if (v.notice) toast(v.notice) }
        return
      }
      set({ cart: qty <= 0 ? state.cart.filter((l) => l.key !== key) : state.cart.map((l) => (l.key === key ? { ...l, qty } : l)) })
    },
    removeLine: async (key: string) => {
      if (remote) {
        const ref = lineRef(key)
        if (!ref) return
        const v = await attempt(() => api<ApiCart>('PATCH', '/cart/items', { ...ref, qty: 0 }))
        if (v) applyCart(v)
        return
      }
      set({ cart: state.cart.filter((l) => l.key !== key) })
    },
    clearCart: async () => {
      if (remote) { const v = await attempt(() => api<ApiCart>('DELETE', '/cart')); if (v) applyCart(v); return }
      set({ cart: [], coupon: null })
    },
    toggleWishlist: async (id: string) => {
      if (remote) {
        const v = await attempt(() => api<ApiCart>('POST', '/cart/wishlist', { product: id }))
        if (v) { applyCart(v); toast(v.saved ? 'Saved to your wishlist ♡' : 'Removed from your wishlist') }
        return
      }
      const has = state.wishlist.includes(id)
      set({ wishlist: has ? state.wishlist.filter((w) => w !== id) : [id, ...state.wishlist] })
      toast(has ? 'Removed from your wishlist' : 'Saved to your wishlist ♡')
    },
    /** Applies (or with null, removes) a coupon. The server decides whether it's valid. */
    applyCoupon: async (code: string | null): Promise<CouponResult> => {
      if (remote) {
        try {
          applyCart(code ? await api<ApiCart>('POST', '/cart/coupon', { code }) : await api<ApiCart>('DELETE', '/cart/coupon'))
          return { ok: true }
        } catch (e) {
          return { ok: false, error: e instanceof ApiError ? e.message : 'Something went wrong. Please try again.' }
        }
      }
      if (!code) { set({ coupon: null }); return { ok: true } }
      const check = checkCoupon(code, cartTotals(state.cart, null).subtotal)
      if (!check.ok) return check
      set({ coupon: check.coupon.code })
      return { ok: true }
    },
    /**
     * Places the order. Throws ApiError (with field errors or bag issues) on failure.
     * `key` must stay the same for retries of one checkout so it is never placed twice.
     */
    checkout: async (input: CheckoutInput, key: string): Promise<Order> => {
      if (remote) {
        try {
          const res = await api<{ order: ApiOrder; accessToken: string | null }>('POST', '/checkout', input, { 'idempotency-key': key })
          if (res.accessToken) orderTokens.set(res.order.number, res.accessToken)
          set({ lastOrder: res.order })
          applyCart(await api<ApiCart>('GET', '/cart'))
          return res.order
        } catch (e) {
          // The bag changed (sold out, price or coupon): refresh it so the page can show why.
          if (e instanceof ApiError && e.status === 409) applyCart(await api<ApiCart>('GET', '/cart').catch(() => ({ lines: [], wishlist: state.wishlist, coupon: null, quote: state.quote! })))
          throw e
        }
      }
      const t = cartTotals(state.cart, state.coupon)
      const order: Order = {
        number: `LY-${10400 + Math.floor(Math.random() * 90)}`, status: 'Pending', createdAt: new Date().toISOString(),
        customer: input.customer, address: input.address,
        items: t.lines.map((l) => ({ productId: l.productId, name: l.product.name, variant: l.variant, image: l.product.image, unitPrice: l.product.price, qty: l.qty, lineTotal: l.product.price * l.qty })),
        subtotal: t.subtotal, discount: t.discount, delivery: t.delivery, total: t.total, coupon: state.coupon ?? undefined,
        payment: { method: input.payment, label: input.payment === 'cod' ? 'Cash on Delivery' : 'Online Payment', status: 'Pending' },
        history: [{ status: 'Pending', at: new Date().toISOString() }], canCancel: true,
      }
      set({ lastOrder: order, cart: [], coupon: null })
      return order
    },
    setUser: (user: ApiUser | null) => set({ user }),
    /** Signs in or registers, then reloads the bag (the server merges the guest bag in). */
    signIn: async (path: '/auth/login' | '/auth/register' | '/auth/reset-password', body: object) => {
      const { user } = await api<{ user: ApiUser }>('POST', path, body)
      set({ user })
      if (remote) applyCart(await api<ApiCart>('GET', '/cart'))
      return user
    },
    signOut: async () => {
      await api('POST', '/auth/logout', {}).catch(() => undefined)
      set({ user: null, lastOrder: null })
      applyCart(await api<ApiCart>('GET', '/cart').catch(() => ({ lines: [], wishlist: [], coupon: null, quote: { count: 0, subtotal: 0, discount: 0, delivery: 0, total: 0, freeDeliveryOver: 0, couponError: null, blocked: false } })))
    },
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
    toast,
    remote,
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

type BagLine = CartLine & { product: Product; unitPrice: number; lineTotal: number; available?: number; issue?: 'unavailable' | 'insufficient_stock' | null }

/**
 * The totals screens should show. In the routed app these are the server's numbers
 * (prices, coupon and delivery checked there); in the Magic Patterns canvas, local ones.
 */
export function bagTotals(s: Pick<ShopState, 'cart' | 'coupon' | 'quote' | 'cartLines' | 'couponLabel'>) {
  if (!s.quote) {
    const t = cartTotals(s.cart, s.coupon)
    return {
      ...t,
      lines: t.lines.map((l): BagLine => ({ ...l, unitPrice: l.product.price, lineTotal: l.product.price * l.qty })),
      couponLabel: s.coupon ? COUPONS[s.coupon]?.label ?? null : null,
      freeDeliveryOver: FREE_DELIVERY_OVER,
      blocked: false,
    }
  }
  const q = s.quote
  const lines: BagLine[] = s.cartLines.map((l) => {
    const known = products.find((p) => p.id === l.productId)
    const product: Product = known ?? { id: l.productId, name: l.name, image: l.image, gallery: [l.image], price: l.unitPrice, collection: '', type: 'Accessories', stock: 0, rating: 0, reviews: 0, blurb: '' }
    return { key: l.key, productId: l.productId, variant: l.variant, qty: l.qty, product, unitPrice: l.unitPrice, lineTotal: l.lineTotal, available: l.available, issue: l.issue }
  })
  return { lines, subtotal: q.subtotal, discount: q.discount, delivery: q.delivery, total: q.total, count: q.count, couponError: q.couponError, couponLabel: s.couponLabel, freeDeliveryOver: q.freeDeliveryOver, blocked: q.blocked }
}
