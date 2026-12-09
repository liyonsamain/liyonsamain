import React, { useEffect, useState } from 'react'
import { api, orderTokens } from '../shared/api'
import { motion } from 'framer-motion'
import { Check, MapPin, Wallet, Package } from 'lucide-react'
import { SiteShell } from '../shared/components/SiteShell'
import { Button, HeartGlyph, Sparkle } from '../shared/components/ui'
import { rs } from '../shared/data/catalog'
import { cartTotals, type Order, useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function OrderConfirmation(props: Props) {
  const { orderNumber, customerName, paymentMethod } = { ...args, ...props }
  const shop = useShop()
  const inStore = shop.lastOrder?.number === orderNumber ? shop.lastOrder : null
  const [fetched, setFetched] = useState<Order | null>(null)
  const [missing, setMissing] = useState(false)

  // After a refresh the order isn't in memory: load it (guests use the token saved at checkout).
  useEffect(() => {
    if (!shop.remote || inStore || !orderNumber) return
    const token = orderTokens.get(orderNumber)
    api<{ order: Order }>('GET', `/orders/${encodeURIComponent(orderNumber)}${token ? `?token=${token}` : ''}`)
      .then((r) => setFetched(r.order))
      .catch(() => setMissing(true))
  }, [shop.remote, inStore, orderNumber])

  const o = inStore ?? fetched ?? (shop.remote ? null : demoOrder(orderNumber, customerName, paymentMethod))
  if (!o) {
    return (
      <SiteShell>
        <div className="mx-auto max-w-lg px-4 py-24 text-center">
          {missing ? (
            <>
              <h1 className="font-display text-3xl font-semibold">We couldn’t show this order</h1>
              <p className="mt-3 text-plum-soft">Sign in to see your orders, or track it with your order number and mobile number.</p>
              <Button size="lg" className="mt-6" onClick={() => shop.navigate('account', { tab: 'tracking', order: orderNumber })}>Track an order</Button>
            </>
          ) : <p className="text-plum-soft" role="status">Loading your order…</p>}
        </div>
      </SiteShell>
    )
  }
  const t = { lines: o.items, subtotal: o.subtotal, delivery: o.delivery, discount: o.discount, total: o.total }
  const address = [o.address.line, o.address.city, o.address.district].join(', ')
  const phone = o.customer.phone

  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
        <div className="relative text-center">
          <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }} className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-pink">
            <Check className="h-12 w-12 text-white" strokeWidth={3} />
          </motion.div>
          <Sparkle className="absolute left-[30%] top-0 h-6 w-6 text-purple" />
          <HeartGlyph className="absolute right-[30%] top-14 h-5 w-5 text-pink" />
          <h1 className="mt-6 font-display text-4xl font-semibold sm:text-5xl">Yay! Your Order Is Confirmed ♡</h1>
          <p className="mx-auto mt-3 max-w-md text-plum-soft">Thank you, {o.customer.name.split(' ')[0]}! We’re getting your little things ready. We’ll contact you on {phone} before dispatch.</p>
          <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm">Order number <b className="text-pink">{o.number}</b></p>
        </div>

        <div className="mt-10 overflow-hidden rounded-[28px] bg-white">
          <div className="grid gap-px bg-line sm:grid-cols-3">
            {[[Package, 'Customer', o.customer.name], [Wallet, 'Payment method', o.payment.label], [MapPin, 'Delivery address', address]].map(([Icon, l, v]) => {
              const I = Icon as typeof Package
              return (
                <div key={l as string} className="bg-white p-5">
                  <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-plum-soft"><I className="h-3.5 w-3.5" /> {l as string}</p>
                  <p className="mt-1.5 font-bold">{v as string}</p>
                </div>
              )
            })}
          </div>
          <div className="border-t border-line p-5 sm:p-7">
            <h2 className="font-display text-xl font-semibold">Order summary</h2>
            <ul className="mt-4 divide-y divide-line">
              {t.lines.map((l) => (
                <li key={`${l.productId}|${l.variant ?? ''}`} className="flex items-center gap-3 py-3">
                  <img src={l.image} alt="" className="h-14 w-14 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1"><p className="font-bold">{l.name}</p><p className="text-sm text-plum-soft">Qty {l.qty}{l.variant ? ` · ${l.variant}` : ''}</p></div>
                  <span className="font-bold">{rs(l.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-line pt-4 text-[15px]">
              <div className="flex justify-between"><dt className="text-plum-soft">Subtotal</dt><dd className="font-bold">{rs(t.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-plum-soft">Delivery</dt><dd className="font-bold">{t.delivery ? rs(t.delivery) : 'Free'}</dd></div>
              {t.discount > 0 && <div className="flex justify-between"><dt className="text-plum-soft">Discount</dt><dd className="font-bold text-success">− {rs(t.discount)}</dd></div>}
              <div className="flex items-baseline justify-between pt-2"><dt className="font-display text-lg font-semibold">Total amount</dt><dd className="text-2xl font-extrabold text-pink">{rs(t.total)}</dd></div>
            </dl>
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button size="lg" onClick={() => shop.navigate('account', { tab: 'tracking', order: o.number })}>Track My Order</Button>
          <Button size="lg" variant="outline" onClick={() => shop.navigate('shop')}>Continue Shopping</Button>
        </div>
      </div>
    </SiteShell>
  )
}

export const args = {
  orderNumber: 'LY-10428',
  customerName: 'Sanduni Perera',
  paymentMethod: 'Cash on Delivery',
}

export const argTypes = {
  orderNumber: { control: 'text' },
  customerName: { control: 'text' },
  paymentMethod: { control: 'radio', options: ['Cash on Delivery', 'Online Payment'] },
}

const DEMO_LINES = [
  { key: 'a', productId: 'satin-scrunchie', variant: 'Pastel mix', qty: 2 },
  { key: 'b', productId: 'mini-plush-keychain', qty: 1 },
  { key: 'c', productId: 'gold-bow-earrings', qty: 1 },
]

/** Sample order for the Magic Patterns canvas. */
function demoOrder(number: string, name: string, paymentLabel: string): Order {
  const t = cartTotals(DEMO_LINES, null)
  return {
    number, status: 'Pending', createdAt: new Date().toISOString(),
    customer: { name, phone: '077 123 4567' }, address: { line: '24/3, Temple Road', city: 'Nugegoda', district: 'Colombo' },
    items: t.lines.map((l) => ({ productId: l.productId, name: l.product.name, variant: l.variant, image: l.product.image, unitPrice: l.product.price, qty: l.qty, lineTotal: l.product.price * l.qty })),
    subtotal: t.subtotal, discount: t.discount, delivery: t.delivery, total: t.total,
    payment: { method: paymentLabel === 'Online Payment' ? 'online' : 'cod', label: paymentLabel, status: 'Pending' },
    history: [], canCancel: true,
  }
}
