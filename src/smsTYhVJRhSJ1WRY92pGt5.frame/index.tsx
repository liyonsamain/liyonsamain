import React, { useCallback, useEffect, useState } from 'react'
import { Check, Heart, KeyRound, LayoutGrid, LogOut, MapPin, Package, Truck, Plus, Pencil, Trash2 } from 'lucide-react'
import { SiteShell } from '../shared/components/SiteShell'
import { Button, Field } from '../shared/components/ui'
import { findProduct, rs } from '../shared/data/catalog'
import { api, ApiError, orderTokens, type ApiAddress, type ApiOrder, type ApiUser } from '../shared/api'
import { useShop } from '../shared/store'

type Props = Partial<typeof args> & { order?: string; guest?: boolean }

const DISTRICTS = ['Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota', 'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale', 'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya']
const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
const fmtTime = (d: string) => new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const payLabel = (o: ApiOrder) => `${o.payment.status}${o.payment.method === 'cod' ? ' (COD)' : ''}`

export default function MyAccount(props: Props) {
  const { tab: initialTab, trackingStep, order: initialOrder, guest } = { ...args, ...props }
  const shop = useShop()
  const live = shop.remote
  const user: ApiUser | null = live ? shop.user : SAMPLE_USER
  const [tab, setTab] = useState(initialTab)
  const [trackId, setTrackId] = useState<string | undefined>(initialOrder ?? (live ? undefined : 'LY-10428'))
  const [orders, setOrders] = useState<ApiOrder[] | null>(live ? null : SAMPLE_ORDERS)
  const [ordersError, setOrdersError] = useState('')
  useEffect(() => setTab(initialTab), [initialTab])
  useEffect(() => { if (initialOrder) setTrackId(initialOrder) }, [initialOrder])

  const loadOrders = useCallback(() => {
    if (!live || !shop.user) return
    setOrdersError('')
    api<{ orders: ApiOrder[] }>('GET', '/account/orders').then((r) => setOrders(r.orders)).catch((e) => setOrdersError(e instanceof ApiError ? e.message : 'Couldn’t load your orders.'))
  }, [live, shop.user])
  useEffect(loadOrders, [loadOrders])

  const go = (id: string) => {
    if (id === 'wishlist') return shop.navigate('wishlist')
    if (id === 'logout') {
      if (!live) return shop.navigate('auth', { mode: 'login' })
      return void shop.signOut().then(() => { shop.toast('You’ve signed out. See you soon ♡'); shop.navigate('home') })
    }
    shop.navigate('account', { tab: id })
    setTab(id)
  }
  const view = (number: string) => { setTrackId(number); shop.navigate('account', { tab: 'tracking', order: number }) }

  // Guests (not signed in) only get order tracking by order number + mobile.
  if (guest || !user) {
    return (
      <SiteShell>
        <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6 lg:px-10">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">Track your order</h1>
          <p className="mt-1 text-sm text-plum-soft">Use the order number from your confirmation and the mobile number you ordered with. <button onClick={() => shop.navigate('auth', { mode: 'login', next: 'account' })} className="font-bold text-purple hover:underline">Sign in</button> to see all your orders.</p>
          <div className="mt-8"><TrackingPanel initialNumber={trackId} guest step={trackingStep} /></div>
        </div>
      </SiteShell>
    )
  }

  const latest = orders?.[0]
  const since = new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

  return (
    <SiteShell>
      <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-center gap-4">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-lavender font-display text-2xl font-semibold text-plum">{user.name.trim()[0]?.toUpperCase()}</div>
          <div>
            <h1 className="font-display text-3xl font-semibold sm:text-4xl">Hi, {user.name.split(' ')[0]} ♡</h1>
            <p className="text-sm text-plum-soft">Member since {since}</p>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
          <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:px-0" aria-label="Account">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => go(id)} aria-current={tab === id ? 'page' : undefined} className={`flex shrink-0 items-center gap-3 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-bold transition-colors duration-150 lg:rounded-2xl ${tab === id ? 'bg-pink text-white' : 'bg-white text-plum hover:bg-blush-soft lg:bg-transparent'}`}>
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </nav>

          <div className="min-w-0">
            {tab === 'dashboard' && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr]">
                  {latest ? (
                    <div className="rounded-[28px] bg-pink p-6 text-white">
                      <p className="text-sm font-bold text-white/85">Latest order · {latest.number}</p>
                      <p className="mt-2 font-display text-3xl font-semibold">{HEADLINE[latest.status] ?? latest.status}</p>
                      <p className="mt-1 text-white/90">Placed on {fmtDate(latest.createdAt)} · {latest.items.reduce((t, i) => t + i.qty, 0)} items · {rs(latest.total)}</p>
                      <button onClick={() => view(latest.number)} className="mt-5 inline-flex h-10 items-center rounded-full bg-cream px-5 text-sm font-bold text-pink hover:bg-white">Track order</button>
                    </div>
                  ) : (
                    <div className="rounded-[28px] bg-pink p-6 text-white">
                      <p className="text-sm font-bold text-white/85">Your orders</p>
                      <p className="mt-2 font-display text-3xl font-semibold">{orders ? 'No orders yet' : 'Loading…'}</p>
                      <p className="mt-1 text-white/90">Your first little thing is waiting ♡</p>
                      <button onClick={() => shop.navigate('shop', { filter: 'new' })} className="mt-5 inline-flex h-10 items-center rounded-full bg-cream px-5 text-sm font-bold text-pink hover:bg-white">Shop New Arrivals</button>
                    </div>
                  )}
                  <ProfileCard user={user} />
                </div>
                <OrdersTable orders={orders} error={ordersError} onRetry={loadOrders} onView={view} limit={3} />
              </div>
            )}

            {tab === 'orders' && <OrdersTable orders={orders} error={ordersError} onRetry={loadOrders} onView={view} />}

            {tab === 'tracking' && (
              trackId
                ? <TrackingPanel key={trackId} initialNumber={trackId} step={trackingStep} onChanged={loadOrders} />
                : <OrdersTable orders={orders} error={ordersError} onRetry={loadOrders} onView={view} title="Choose an order to track" />
            )}

            {tab === 'addresses' && <Addresses user={user} />}

            {tab === 'password' && <ChangePassword />}
          </div>
        </div>
      </div>
    </SiteShell>
  )
}

export const args = {
  tab: 'dashboard',
  trackingStep: 4,
}

export const argTypes = {
  tab: { control: 'select', options: ['dashboard', 'orders', 'tracking', 'addresses', 'password'] },
  trackingStep: { control: 'range', min: 0, max: 5, step: 1 },
}

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'orders', label: 'My Orders', icon: Package },
  { id: 'tracking', label: 'Order Tracking', icon: Truck },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
  { id: 'password', label: 'Change Password', icon: KeyRound },
  { id: 'logout', label: 'Logout', icon: LogOut },
]

const HEADLINE: Record<string, string> = { Pending: 'Order received', Confirmed: 'Order confirmed', Processing: 'Being prepared', Packed: 'Packed with love', Dispatched: 'On its way to you', Delivered: 'Delivered ♡', Cancelled: 'Cancelled', Returned: 'Returned' }
const STATUS_TONE: Record<string, string> = { Pending: 'bg-butter/60 text-plum', Confirmed: 'bg-lavender/50 text-plum', Processing: 'bg-butter/60 text-plum', Packed: 'bg-blush/60 text-plum', Dispatched: 'bg-sky/50 text-plum', Delivered: 'bg-mint/60 text-plum', Cancelled: 'bg-plum/10 text-plum-soft', Returned: 'bg-plum/10 text-plum-soft' }

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

function ProfileCard({ user }: { user: ApiUser }) {
  const shop = useShop()
  const [editing, setEditing] = useState(false)
  const [v, setV] = useState({ name: user.name, phone: user.phone ?? '', email: user.email ?? '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!shop.remote) { setEditing(false); return }
    setBusy(true)
    try {
      const r = await api<{ user: ApiUser }>('PATCH', '/account/profile', { name: v.name.trim(), phone: v.phone.trim(), email: v.email.trim() })
      shop.setUser(r.user)
      setEditing(false)
      setErrors({})
      shop.toast('Profile saved ♡')
    } catch (err) {
      setErrors(err instanceof ApiError ? (err.fields ?? { name: err.message }) : { name: 'Something went wrong. Please try again.' })
    } finally { setBusy(false) }
  }

  return (
    <div className="rounded-[28px] bg-white p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">Profile</h2>
        {!editing && <button onClick={() => { setV({ name: user.name, phone: user.phone ?? '', email: user.email ?? '' }); setEditing(true) }} className="inline-flex items-center gap-1.5 text-sm font-bold text-purple hover:underline"><Pencil className="h-3.5 w-3.5" /> Edit</button>}
      </div>
      {editing ? (
        <form onSubmit={save} noValidate className="mt-3 space-y-3">
          <Field label="Name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} error={errors.name} autoComplete="name" />
          <Field label="Mobile" type="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} error={errors.phone} autoComplete="tel" />
          <Field label="Email" optional type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} error={errors.email} autoComplete="email" />
          <div className="flex gap-2"><Button type="submit" size="sm" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button><Button type="button" size="sm" variant="outline" onClick={() => { setEditing(false); setErrors({}) }}>Cancel</Button></div>
        </form>
      ) : (
        <dl className="mt-3 space-y-2 text-sm">
          <div><dt className="text-plum-soft">Name</dt><dd className="font-bold">{user.name}</dd></div>
          <div><dt className="text-plum-soft">Mobile</dt><dd className="font-bold">{user.phone ?? '—'}</dd></div>
          <div><dt className="text-plum-soft">Email</dt><dd className="font-bold">{user.email ?? '—'}</dd></div>
        </dl>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

function OrdersTable({ orders, error, onRetry, onView, limit, title }: { orders: ApiOrder[] | null; error?: string; onRetry?: () => void; onView: (id: string) => void; limit?: number; title?: string }) {
  const shop = useShop()
  const rows = orders?.slice(0, limit) ?? []
  return (
    <div className="rounded-[28px] bg-white p-5 sm:p-6">
      <h2 className="font-display text-xl font-semibold">{title ?? (limit ? 'Recent orders' : 'My Orders')}</h2>
      {error ? (
        <div className="mt-4 text-sm" role="alert"><p className="text-danger">{error}</p>{onRetry && <button onClick={onRetry} className="mt-2 font-bold text-purple hover:underline">Try again</button>}</div>
      ) : !orders ? (
        <div className="mt-4 space-y-3" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="h-12 animate-pulse rounded-2xl bg-blush-soft/60" />)}</div>
      ) : rows.length === 0 ? (
        <div className="mt-4 rounded-2xl bg-cream p-6 text-center">
          <p className="font-bold">No orders yet</p>
          <p className="mt-1 text-sm text-plum-soft">When you place an order, it’ll show up here.</p>
          <Button size="sm" className="mt-4" onClick={() => shop.navigate('shop', { filter: 'all' })}>Start shopping</Button>
        </div>
      ) : (
        <>
          <div className="mt-4 hidden md:block">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-line text-left text-xs font-extrabold uppercase tracking-wider text-plum-soft"><th className="py-3">Order</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th><th /></tr></thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.number} className="border-b border-line last:border-0">
                    <td className="py-4 font-bold">{o.number}</td><td className="text-plum-soft">{fmtDate(o.createdAt)}</td><td className="font-bold">{rs(o.total)}</td><td>{payLabel(o)}</td>
                    <td><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_TONE[o.status] ?? 'bg-cream'}`}>{o.status}</span></td>
                    <td className="text-right"><button onClick={() => onView(o.number)} className="font-bold text-purple hover:underline">View Details</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-3 divide-y divide-line md:hidden">
            {rows.map((o) => (
              <li key={o.number} className="flex items-center justify-between gap-3 py-4">
                <div><p className="font-bold">{o.number}</p><p className="text-xs text-plum-soft">{fmtDate(o.createdAt)} · {payLabel(o)}</p><span className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_TONE[o.status] ?? 'bg-cream'}`}>{o.status}</span></div>
                <div className="text-right"><p className="font-bold">{rs(o.total)}</p><button onClick={() => onView(o.number)} className="text-sm font-bold text-purple">View</button></div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Tracking                                                            */
/* ------------------------------------------------------------------ */

const FLOW: [string, string][] = [['Pending', 'Order Placed'], ['Confirmed', 'Order Confirmed'], ['Processing', 'Processing'], ['Packed', 'Packed'], ['Dispatched', 'Dispatched'], ['Delivered', 'Delivered']]

/** Loads an order (own account or saved guest token), or lets a guest look one up by number + mobile. */
function TrackingPanel({ initialNumber, guest, step, onChanged }: { initialNumber?: string; guest?: boolean; step: number; onChanged?: () => void }) {
  const shop = useShop()
  const [order, setOrder] = useState<ApiOrder | null>(shop.remote ? null : sampleTracked(initialNumber ?? 'LY-10428', step))
  const [lookup, setLookup] = useState({ number: initialNumber ?? '', phone: '' })
  const [needLookup, setNeedLookup] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)

  useEffect(() => {
    if (!shop.remote) return
    if (!initialNumber) { setNeedLookup(true); return }
    const token = orderTokens.get(initialNumber)
    api<{ order: ApiOrder }>('GET', `/orders/${encodeURIComponent(initialNumber)}${token ? `?token=${token}` : ''}`)
      .then((r) => setOrder(r.order))
      .catch(() => setNeedLookup(true))
  }, [shop.remote, initialNumber])

  const find = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    try { setOrder((await api<{ order: ApiOrder }>('POST', '/orders/track', lookup)).order); setNeedLookup(false) } catch (err) { setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.') } finally { setBusy(false) }
  }

  const cancel = async () => {
    if (!order) return
    if (!shop.remote) { setConfirmCancel(false); return }
    setBusy(true)
    try {
      const token = orderTokens.get(order.number)
      const r = await api<{ order: ApiOrder }>('POST', `/orders/${encodeURIComponent(order.number)}/cancel${token ? `?token=${token}` : ''}`, {})
      setOrder(r.order)
      shop.toast('Your order has been cancelled')
      onChanged?.()
    } catch (err) { shop.toast(err instanceof ApiError ? err.message : 'Couldn’t cancel. Please contact us.') } finally { setBusy(false); setConfirmCancel(false) }
  }

  if (!order && (needLookup || guest)) {
    return (
      <form onSubmit={find} noValidate className="max-w-md space-y-4 rounded-[28px] bg-white p-6">
        <h2 className="font-display text-2xl font-semibold">Find your order</h2>
        <Field label="Order number" placeholder="LY-10001" value={lookup.number} onChange={(e) => setLookup({ ...lookup, number: e.target.value })} />
        <Field label="Mobile number" type="tel" placeholder="077 123 4567" value={lookup.phone} onChange={(e) => setLookup({ ...lookup, phone: e.target.value })} error={error || undefined} />
        <Button type="submit" disabled={busy || !lookup.number || !lookup.phone}>{busy ? 'Looking…' : 'Track Order'}</Button>
      </form>
    )
  }
  if (!order) return <div className="h-64 animate-pulse rounded-[28px] bg-white" aria-busy="true" />

  const stopped = order.status === 'Cancelled' || order.status === 'Returned'
  const at = (s: string) => order.history.find((h) => h.status === s)?.at
  const reached = FLOW.reduce((n, [s], i) => (at(s) || order.status === s ? i : n), 0)

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <div className="rounded-[28px] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-sm text-plum-soft">Tracking order</p><h2 className="font-display text-3xl font-semibold">{order.number}</h2></div>
          <span className={`rounded-full px-3 py-1.5 text-sm font-bold ${STATUS_TONE[order.status] ?? 'bg-sky/50'}`}>{order.status === 'Pending' ? 'Order Placed' : order.status}</span>
        </div>
        {stopped ? (
          <p className="mt-8 rounded-2xl bg-cream p-5 text-sm">This order was {order.status.toLowerCase()} on <b>{fmtTime(at(order.status) ?? order.createdAt)}</b>. If you paid online, any refund is handled by our team.</p>
        ) : (
          <ol className="mt-8">
            {FLOW.map(([s, label], i) => {
              const done = i <= reached
              const current = i === reached
              const time = at(s)
              return (
                <li key={s} className="relative flex gap-4 pb-8 last:pb-0">
                  {i < FLOW.length - 1 && <span className={`absolute left-[15px] top-8 h-[calc(100%-32px)] w-0.5 ${i < reached ? 'bg-pink' : 'bg-line'}`} />}
                  <span className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full ${done ? 'bg-pink text-white' : 'border-2 border-line bg-white'} ${current ? 'ring-4 ring-blush' : ''}`}>{done && <Check className="h-4 w-4" strokeWidth={3} />}</span>
                  <div className="pt-1"><p className={`font-bold ${done ? 'text-plum' : 'text-plum-soft'}`}>{label}</p><p className="text-sm text-plum-soft">{time ? fmtTime(time) : done ? 'Done' : 'Pending'}</p></div>
                </li>
              )
            })}
          </ol>
        )}
        {order.canCancel && (
          <div className="mt-8 border-t border-line pt-5">
            {confirmCancel ? (
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="font-bold">Cancel this order?</span>
                <Button size="sm" variant="outline" onClick={cancel} disabled={busy}>{busy ? 'Cancelling…' : 'Yes, cancel it'}</Button>
                <button onClick={() => setConfirmCancel(false)} className="font-bold text-plum-soft hover:underline">Keep my order</button>
              </div>
            ) : <button onClick={() => setConfirmCancel(true)} className="text-sm font-bold text-plum-soft hover:text-danger">Cancel order</button>}
          </div>
        )}
      </div>
      <div className="space-y-4">
        <div className="rounded-[28px] bg-white p-6">
          <h3 className="font-display text-lg font-semibold">Tracking info</h3>
          {order.tracking ? (
            <dl className="mt-3 space-y-2 text-sm"><div><dt className="text-plum-soft">Courier</dt><dd className="font-bold">{order.tracking.courier || 'Courier'}</dd></div><div><dt className="text-plum-soft">Tracking no.</dt><dd className="font-bold">{order.tracking.number}</dd></div></dl>
          ) : <p className="mt-2 text-sm text-plum-soft">Tracking details appear here once your parcel is dispatched.</p>}
          <p className="mt-4 text-sm"><span className="text-plum-soft">Deliver to:</span> <b>{[order.address.line, order.address.city, order.address.district].join(', ')}</b></p>
        </div>
        <div className="rounded-[28px] bg-white p-6">
          <h3 className="font-display text-lg font-semibold">Items</h3>
          <ul className="mt-3 space-y-3">
            {order.items.map((it) => <li key={`${it.productId}|${it.variant ?? ''}`} className="flex items-center gap-3"><img src={it.image} alt="" className="h-11 w-11 rounded-xl object-cover" /><span className="flex-1 text-sm font-bold">{it.name}{it.variant ? ` · ${it.variant}` : ''}<span className="block text-xs font-semibold text-plum-soft">Qty {it.qty}</span></span><span className="text-sm font-bold">{rs(it.lineTotal)}</span></li>)}
          </ul>
          <p className="mt-4 flex justify-between border-t border-line pt-3 text-sm"><span className="text-plum-soft">Total · {order.payment.label}</span><b>{rs(order.total)}</b></p>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Addresses                                                           */
/* ------------------------------------------------------------------ */

type AddressDraft = { _id?: string; label: string; line: string; city: string; district: string; isDefault: boolean }

function Addresses({ user }: { user: ApiUser }) {
  const shop = useShop()
  const [draft, setDraft] = useState<AddressDraft | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  const run = async (fn: () => Promise<{ user: ApiUser }>, ok: string) => {
    if (!shop.remote) { setDraft(null); return }
    setBusy(true)
    try { shop.setUser((await fn()).user); setDraft(null); setErrors({}); shop.toast(ok) } catch (err) { setErrors(err instanceof ApiError ? (err.fields ?? { line: err.message }) : { line: 'Something went wrong.' }) } finally { setBusy(false) }
  }
  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft) return
    const body = { label: draft.label.trim() || 'Home', line: draft.line.trim(), city: draft.city.trim(), district: draft.district, isDefault: draft.isDefault }
    void run(() => draft._id ? api('PUT', `/account/addresses/${draft._id}`, body) : api('POST', '/account/addresses', body), 'Address saved ♡')
  }
  const remove = (a: ApiAddress) => void run(() => api('DELETE', `/account/addresses/${a._id}`), 'Address removed')
  const makeDefault = (a: ApiAddress) => void run(() => api('PUT', `/account/addresses/${a._id}`, { label: a.label, line: a.line, city: a.city, district: a.district, isDefault: true }), 'Default address updated')

  return (
    <div>
      <h2 className="mb-5 font-display text-2xl font-semibold">Saved Addresses</h2>
      {draft && (
        <form onSubmit={save} noValidate className="mb-6 grid gap-4 rounded-[24px] bg-white p-5 sm:grid-cols-2">
          <Field label="Label" placeholder="Home, Hostel, Office" value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">District</span>
            <select value={draft.district} onChange={(e) => setDraft({ ...draft, district: e.target.value })} className="h-12 w-full rounded-2xl border-2 border-line bg-white px-4 text-[15px] outline-none focus:border-pink">{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>
          </label>
          <Field label="Address" placeholder="House no., street" className="sm:col-span-2" value={draft.line} onChange={(e) => setDraft({ ...draft, line: e.target.value })} error={errors.line} autoComplete="street-address" />
          <Field label="City" value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} error={errors.city} />
          <label className="flex items-center gap-2 self-end pb-3 text-sm font-bold"><input type="checkbox" checked={draft.isDefault} onChange={(e) => setDraft({ ...draft, isDefault: e.target.checked })} className="h-4 w-4 accent-pink" /> Use as my default address</label>
          <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save address'}</Button><Button type="button" variant="outline" onClick={() => { setDraft(null); setErrors({}) }}>Cancel</Button></div>
        </form>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {user.addresses.map((a) => (
          <div key={a._id} className={`rounded-[24px] border-2 bg-white p-5 ${a.isDefault ? 'border-pink' : 'border-transparent'}`}>
            <div className="flex items-center justify-between"><p className="font-bold">{a.label}</p>{a.isDefault ? <span className="rounded-full bg-blush-soft px-2.5 py-1 text-xs font-bold text-pink">Default</span> : <button onClick={() => makeDefault(a)} className="text-xs font-bold text-purple hover:underline">Make default</button>}</div>
            <p className="mt-2 text-sm text-plum-soft">{a.name ?? user.name} · {a.phone ?? user.phone}<br />{a.line}, {a.city}, {a.district}</p>
            <div className="mt-4 flex gap-4">
              <button onClick={() => setDraft({ _id: a._id, label: a.label, line: a.line, city: a.city, district: a.district, isDefault: a.isDefault })} className="inline-flex items-center gap-1.5 text-sm font-bold text-purple hover:underline"><Pencil className="h-3.5 w-3.5" /> Edit</button>
              <button onClick={() => remove(a)} className="inline-flex items-center gap-1.5 text-sm font-bold text-plum-soft hover:text-danger"><Trash2 className="h-3.5 w-3.5" /> Remove</button>
            </div>
          </div>
        ))}
        <button onClick={() => setDraft({ label: user.addresses.length ? 'Other' : 'Home', line: '', city: '', district: 'Colombo', isDefault: user.addresses.length === 0 })} className="grid min-h-[150px] place-items-center rounded-[24px] border-2 border-dashed border-lavender text-sm font-bold text-purple hover:bg-white"><span className="flex items-center gap-2"><Plus className="h-4 w-4" /> Add new address</span></button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Password                                                            */
/* ------------------------------------------------------------------ */

function ChangePassword() {
  const shop = useShop()
  const [v, setV] = useState({ current: '', password: '', confirm: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (!v.current) er.current = 'Enter your current password'
    if (v.password.length < 8 || !/[A-Za-z]/.test(v.password) || !/\d/.test(v.password)) er.password = 'Use at least 8 characters, with letters and numbers'
    if (v.confirm !== v.password) er.confirm = 'Passwords don’t match'
    setErrors(er)
    if (Object.keys(er).length) return
    if (!shop.remote) { shop.toast('Password updated ♡'); return }
    setBusy(true)
    try {
      await api('POST', '/auth/change-password', { current: v.current, password: v.password })
      setV({ current: '', password: '', confirm: '' })
      shop.toast('Password updated ♡ Other devices have been signed out.')
    } catch (err) { setErrors(err instanceof ApiError ? (err.fields ?? { current: err.message }) : { current: 'Something went wrong.' }) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} noValidate className="max-w-md space-y-4 rounded-[28px] bg-white p-6">
      <h2 className="font-display text-2xl font-semibold">Change Password</h2>
      <Field label="Current password" type="password" autoComplete="current-password" value={v.current} onChange={(e) => setV({ ...v, current: e.target.value })} error={errors.current} />
      <Field label="New password" type="password" autoComplete="new-password" hint="At least 8 characters, with letters and numbers" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} error={errors.password} />
      <Field label="Confirm new password" type="password" autoComplete="new-password" value={v.confirm} onChange={(e) => setV({ ...v, confirm: e.target.value })} error={errors.confirm} />
      <Button type="submit" disabled={busy}>{busy ? 'Updating…' : 'Update Password'}</Button>
    </form>
  )
}

/* ------------------------------------------------------------------ */
/* Sample data for the Magic Patterns canvas only                      */
/* ------------------------------------------------------------------ */

const SAMPLE_USER: ApiUser = {
  id: 'sample', name: 'Sanduni Perera', phone: '077 123 4567', email: 'sanduni.p@gmail.com', role: 'customer', createdAt: '2025-03-01T00:00:00Z',
  addresses: [
    { _id: 'a1', label: 'Home', line: '24/3, Temple Road', city: 'Nugegoda', district: 'Colombo', isDefault: true },
    { _id: 'a2', label: 'Hostel', line: 'Block C, Room 12, University of Peradeniya', city: 'Peradeniya', district: 'Kandy', isDefault: false },
  ],
}

const sampleOrder = (number: string, createdAt: string, total: number, status: string, payStatus: string): ApiOrder => ({
  number, status, createdAt, customer: { name: 'Sanduni Perera', phone: '077 123 4567' }, address: { line: '24/3, Temple Road', city: 'Nugegoda', district: 'Colombo' },
  items: ['satin-scrunchie', 'mini-plush-keychain', 'gold-bow-earrings'].map((id) => { const p = findProduct(id); return { productId: id, name: p.name, image: p.image, unitPrice: p.price, qty: 1, lineTotal: p.price } }),
  subtotal: total, discount: 0, delivery: 0, total, payment: { method: 'cod', label: 'Cash on Delivery', status: payStatus }, history: [], canCancel: false,
})

const SAMPLE_ORDERS: ApiOrder[] = [
  sampleOrder('LY-10428', '2025-06-10T10:42:00Z', 2810, 'Dispatched', 'Pending'),
  sampleOrder('LY-10377', '2025-05-22T08:15:00Z', 1490, 'Delivered', 'Paid'),
  sampleOrder('LY-10311', '2025-05-03T12:30:00Z', 3240, 'Delivered', 'Paid'),
  sampleOrder('LY-10264', '2025-04-14T09:05:00Z', 890, 'Cancelled', 'Refunded'),
]

function sampleTracked(number: string, step: number): ApiOrder {
  const times = ['2025-06-10T10:42:00Z', '2025-06-10T13:00:00Z', '2025-06-11T04:35:00Z', '2025-06-11T10:10:00Z', '2025-06-12T03:45:00Z', '2025-06-13T06:00:00Z']
  return { ...sampleOrder(number, times[0], 2810, FLOW[step][0], 'Pending'), history: FLOW.slice(0, step + 1).map(([s], i) => ({ status: s, at: times[i] })), tracking: step >= 4 ? { courier: 'Courier partner (placeholder)', number: 'CR-2209-48813' } : undefined }
}
