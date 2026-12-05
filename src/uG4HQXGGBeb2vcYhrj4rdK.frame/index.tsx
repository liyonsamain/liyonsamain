import React from 'react'
import { motion } from 'framer-motion'
import { Check, MapPin, Wallet, Package } from 'lucide-react'
import { SiteShell } from '../shared/components/SiteShell'
import { Button, HeartGlyph, Sparkle } from '../shared/components/ui'
import { rs } from '../shared/data/catalog'
import { cartTotals, useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function OrderConfirmation(props: Props) {
  const { orderNumber, customerName, paymentMethod } = { ...args, ...props }
  const shop = useShop()
  const o = shop.lastOrder
  const t = cartTotals(o?.lines ?? DEMO_LINES, o?.coupon ?? null)
  const address = o?.address ?? '24/3, Temple Road, Nugegoda, Colombo'
  const phone = o?.phone ?? '077 123 4567'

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
          <p className="mx-auto mt-3 max-w-md text-plum-soft">Thank you, {customerName.split(' ')[0]}! We’re getting your little things ready. We’ll contact you on {phone} before dispatch.</p>
          <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm">Order number <b className="text-pink">{o?.number ?? orderNumber}</b></p>
        </div>

        <div className="mt-10 overflow-hidden rounded-[28px] bg-white">
          <div className="grid gap-px bg-line sm:grid-cols-3">
            {[[Package, 'Customer', o?.name ?? customerName], [Wallet, 'Payment method', o?.payment ?? paymentMethod], [MapPin, 'Delivery address', address]].map(([Icon, l, v]) => {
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
                <li key={l.key} className="flex items-center gap-3 py-3">
                  <img src={l.product.image} alt="" className="h-14 w-14 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1"><p className="font-bold">{l.product.name}</p><p className="text-sm text-plum-soft">Qty {l.qty}{l.variant ? ` · ${l.variant}` : ''}</p></div>
                  <span className="font-bold">{rs(l.product.price * l.qty)}</span>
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
          <Button size="lg" onClick={() => shop.navigate('account', { tab: 'tracking' })}>Track My Order</Button>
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
