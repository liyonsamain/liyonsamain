import React, { useEffect, useState } from 'react'
import { Check, Heart, KeyRound, LayoutGrid, LogOut, MapPin, Package, Truck, Plus, Pencil } from 'lucide-react'
import { SiteShell } from '../shared/components/SiteShell'
import { Button, Field } from '../shared/components/ui'
import { findProduct, rs } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function MyAccount(props: Props) {
  const { tab: initialTab, trackingStep } = { ...args, ...props }
  const shop = useShop()
  const [tab, setTab] = useState(initialTab)
  const [trackId, setTrackId] = useState('LY-10428')
  useEffect(() => setTab(initialTab), [initialTab])

  return (
    <SiteShell>
      <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-center gap-4">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-lavender font-display text-2xl font-semibold text-plum">S</div>
          <div>
            <h1 className="font-display text-3xl font-semibold sm:text-4xl">Hi, Sanduni ♡</h1>
            <p className="text-sm text-plum-soft">Member since March 2025</p>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
          <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:px-0">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => (id === 'wishlist' ? shop.navigate('wishlist') : id === 'logout' ? shop.navigate('auth', { mode: 'login' }) : setTab(id))} className={`flex shrink-0 items-center gap-3 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-bold transition-colors duration-150 lg:rounded-2xl ${tab === id ? 'bg-pink text-white' : 'bg-white text-plum hover:bg-blush-soft lg:bg-transparent'}`}>
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </nav>

          <div className="min-w-0">
            {tab === 'dashboard' && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr]">
                  <div className="rounded-[28px] bg-pink p-6 text-white">
                    <p className="text-sm font-bold text-white/85">Latest order · LY-10428</p>
                    <p className="mt-2 font-display text-3xl font-semibold">On its way to you</p>
                    <p className="mt-1 text-white/90">Dispatched on 12 June · 3 items · {rs(2810)}</p>
                    <button onClick={() => setTab('tracking')} className="mt-5 inline-flex h-10 items-center rounded-full bg-cream px-5 text-sm font-bold text-pink hover:bg-white">Track order</button>
                  </div>
                  <div className="rounded-[28px] bg-white p-6">
                    <h2 className="font-display text-lg font-semibold">Profile</h2>
                    <dl className="mt-3 space-y-2 text-sm">
                      <div><dt className="text-plum-soft">Name</dt><dd className="font-bold">Sanduni Perera</dd></div>
                      <div><dt className="text-plum-soft">Mobile</dt><dd className="font-bold">077 123 4567</dd></div>
                      <div><dt className="text-plum-soft">Email</dt><dd className="font-bold">sanduni.p@gmail.com</dd></div>
                    </dl>
                  </div>
                </div>
                <OrdersTable onView={() => setTab('tracking')} limit={3} />
              </div>
            )}

            {tab === 'orders' && <OrdersTable onView={(id) => { setTrackId(id); setTab('tracking') }} />}

            {tab === 'tracking' && <Tracking id={trackId} step={trackingStep} />}

            {tab === 'addresses' && (
              <div>
                <h2 className="mb-5 font-display text-2xl font-semibold">Saved Addresses</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {[['Home', '24/3, Temple Road, Nugegoda, Colombo', true], ['Hostel', 'Block C, Room 12, University of Peradeniya, Kandy', false]].map(([l, a, d]) => (
                    <div key={l as string} className={`rounded-[24px] border-2 bg-white p-5 ${d ? 'border-pink' : 'border-transparent'}`}>
                      <div className="flex items-center justify-between"><p className="font-bold">{l as string}</p>{d && <span className="rounded-full bg-blush-soft px-2.5 py-1 text-xs font-bold text-pink">Default</span>}</div>
                      <p className="mt-2 text-sm text-plum-soft">Sanduni Perera · 077 123 4567<br />{a as string}</p>
                      <button className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-purple hover:underline"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                    </div>
                  ))}
                  <button className="grid min-h-[150px] place-items-center rounded-[24px] border-2 border-dashed border-lavender text-sm font-bold text-purple hover:bg-white"><span className="flex items-center gap-2"><Plus className="h-4 w-4" /> Add new address</span></button>
                </div>
              </div>
            )}

            {tab === 'password' && (
              <form onSubmit={(e) => { e.preventDefault(); shop.toast('Password updated ♡') }} className="max-w-md space-y-4 rounded-[28px] bg-white p-6">
                <h2 className="font-display text-2xl font-semibold">Change Password</h2>
                <Field label="Current password" type="password" />
                <Field label="New password" type="password" hint="At least 8 characters" />
                <Field label="Confirm new password" type="password" />
                <Button type="submit">Update Password</Button>
              </form>
            )}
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

const ORDERS = [
  { id: 'LY-10428', date: '10 Jun 2025', total: 2810, pay: 'Pending (COD)', status: 'Dispatched' },
  { id: 'LY-10377', date: '22 May 2025', total: 1490, pay: 'Paid', status: 'Delivered' },
  { id: 'LY-10311', date: '03 May 2025', total: 3240, pay: 'Paid', status: 'Delivered' },
  { id: 'LY-10264', date: '14 Apr 2025', total: 890, pay: 'Refunded', status: 'Cancelled' },
]

const STATUS_TONE: Record<string, string> = { Dispatched: 'bg-sky/50 text-plum', Delivered: 'bg-mint/60 text-plum', Cancelled: 'bg-plum/10 text-plum-soft', Processing: 'bg-butter/60 text-plum' }

function OrdersTable({ onView, limit }: { onView: (id: string) => void; limit?: number }) {
  const rows = ORDERS.slice(0, limit)
  return (
    <div className="rounded-[28px] bg-white p-5 sm:p-6">
      <h2 className="font-display text-xl font-semibold">{limit ? 'Recent orders' : 'My Orders'}</h2>
      <div className="mt-4 hidden md:block">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-line text-left text-xs font-extrabold uppercase tracking-wider text-plum-soft"><th className="py-3">Order</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th><th /></tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id} className="border-b border-line last:border-0">
                <td className="py-4 font-bold">{o.id}</td><td className="text-plum-soft">{o.date}</td><td className="font-bold">{rs(o.total)}</td><td>{o.pay}</td>
                <td><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_TONE[o.status]}`}>{o.status}</span></td>
                <td className="text-right"><button onClick={() => onView(o.id)} className="font-bold text-purple hover:underline">View Details</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-3 divide-y divide-line md:hidden">
        {rows.map((o) => (
          <li key={o.id} className="flex items-center justify-between gap-3 py-4">
            <div><p className="font-bold">{o.id}</p><p className="text-xs text-plum-soft">{o.date} · {o.pay}</p><span className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_TONE[o.status]}`}>{o.status}</span></div>
            <div className="text-right"><p className="font-bold">{rs(o.total)}</p><button onClick={() => onView(o.id)} className="text-sm font-bold text-purple">View</button></div>
          </li>
        ))}
      </ul>
    </div>
  )
}

const STEPS = [
  ['Order Placed', '10 Jun, 4:12 PM'],
  ['Order Confirmed', '10 Jun, 6:30 PM'],
  ['Processing', '11 Jun, 10:05 AM'],
  ['Packed', '11 Jun, 3:40 PM'],
  ['Dispatched', '12 Jun, 9:15 AM'],
  ['Delivered', 'Pending'],
]

function Tracking({ id, step }: { id: string; step: number }) {
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <div className="rounded-[28px] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-sm text-plum-soft">Tracking order</p><h2 className="font-display text-3xl font-semibold">{id}</h2></div>
          <span className="rounded-full bg-sky/50 px-3 py-1.5 text-sm font-bold">{STEPS[step][0]}</span>
        </div>
        <ol className="mt-8">
          {STEPS.map(([label, time], i) => {
            const done = i <= step
            const current = i === step
            return (
              <li key={label} className="relative flex gap-4 pb-8 last:pb-0">
                {i < STEPS.length - 1 && <span className={`absolute left-[15px] top-8 h-[calc(100%-32px)] w-0.5 ${i < step ? 'bg-pink' : 'bg-line'}`} />}
                <span className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full ${done ? 'bg-pink text-white' : 'border-2 border-line bg-white'} ${current ? 'ring-4 ring-blush' : ''}`}>{done && <Check className="h-4 w-4" strokeWidth={3} />}</span>
                <div className="pt-1"><p className={`font-bold ${done ? 'text-plum' : 'text-plum-soft'}`}>{label}</p><p className="text-sm text-plum-soft">{i <= step ? time : 'Pending'}</p></div>
              </li>
            )
          })}
        </ol>
      </div>
      <div className="space-y-4">
        <div className="rounded-[28px] bg-white p-6">
          <h3 className="font-display text-lg font-semibold">Tracking info</h3>
          {step >= 4 ? (
            <dl className="mt-3 space-y-2 text-sm"><div><dt className="text-plum-soft">Courier</dt><dd className="font-bold">Courier partner (placeholder)</dd></div><div><dt className="text-plum-soft">Tracking no.</dt><dd className="font-bold">CR-2209-48813</dd></div></dl>
          ) : <p className="mt-2 text-sm text-plum-soft">Tracking details appear here once your parcel is dispatched.</p>}
        </div>
        <div className="rounded-[28px] bg-white p-6">
          <h3 className="font-display text-lg font-semibold">Items</h3>
          <ul className="mt-3 space-y-3">
            {['satin-scrunchie', 'mini-plush-keychain', 'gold-bow-earrings'].map((pid) => { const p = findProduct(pid); return <li key={pid} className="flex items-center gap-3"><img src={p.image} alt="" className="h-11 w-11 rounded-xl object-cover" /><span className="flex-1 text-sm font-bold">{p.name}</span></li> })}
          </ul>
        </div>
      </div>
    </div>
  )
}
