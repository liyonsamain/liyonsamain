import React, { useState } from 'react'
import { ArrowLeft, Lock, Minus, Plus, ShoppingBag, Tag, Trash2, Truck } from 'lucide-react'
import { SiteShell } from '../shared/components/SiteShell'
import { Breadcrumbs, Button, Sparkle } from '../shared/components/ui'
import { rs } from '../shared/data/catalog'
import { cartTotals, checkCoupon, COUPONS, FREE_DELIVERY_OVER, useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function Cart(props: Props) {
  const { state } = { ...args, ...props }
  const shop = useShop()
  const t = cartTotals(state === 'empty' ? [] : shop.cart, shop.coupon)
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState('')
  const toFree = Math.max(0, FREE_DELIVERY_OVER - t.subtotal)

  const apply = () => {
    const c = code.trim().toUpperCase()
    if (!c) return
    const check = checkCoupon(c, t.subtotal)
    if (check.ok) { shop.applyCoupon(c); setCodeError(''); setCode(''); shop.toast(`${c} applied — ${COUPONS[c].label}`) }
    else setCodeError(check.error)
  }

  return (
    <SiteShell>
      <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-10">
        <Breadcrumbs items={[{ label: 'Home', onClick: () => shop.navigate('home') }, { label: 'Shopping Bag' }]} />
        <h1 className="mt-4 font-display text-4xl font-semibold sm:text-5xl">Your Bag {t.count > 0 && <span className="text-2xl text-plum-soft">({t.count})</span>}</h1>

        {t.lines.length === 0 ? (
          <div className="mt-10 rounded-[32px] bg-white px-6 py-16 text-center">
            <div className="relative mx-auto grid h-28 w-28 place-items-center rounded-full bg-blush-soft">
              <ShoppingBag className="h-12 w-12 text-pink" />
              <Sparkle className="absolute -right-1 top-2 h-6 w-6 text-purple" />
            </div>
            <h2 className="mt-6 font-display text-3xl font-semibold">Your bag is feeling a little empty</h2>
            <p className="mx-auto mt-2 max-w-sm text-plum-soft">Let’s find some lovely little things to fill it up.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button size="lg" onClick={() => shop.navigate('shop', { filter: 'new' })}>Shop New Arrivals</Button>
              <Button size="lg" variant="outline" onClick={() => shop.navigate('wishlist')}>View Wishlist</Button>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_380px] xl:gap-12">
            <div>
              <div className={`mb-5 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm ${toFree === 0 ? 'bg-mint/40' : 'bg-butter/40'}`}>
                <Truck className="h-5 w-5 shrink-0" />
                {toFree === 0 ? <span><b>Yay!</b> Your order qualifies for free delivery.</span> : <span>Add <b>{rs(toFree)}</b> more for free delivery.</span>}
              </div>
              <div className="hidden grid-cols-[1fr_120px_140px_100px] gap-4 border-b border-line pb-3 text-xs font-extrabold uppercase tracking-wider text-plum-soft md:grid">
                <span>Product</span><span>Price</span><span>Quantity</span><span className="text-right">Total</span>
              </div>
              <ul className="divide-y divide-line">
                {t.lines.map((l) => (
                  <li key={l.key} className="grid grid-cols-[88px_1fr] gap-4 py-5 md:grid-cols-[1fr_120px_140px_100px] md:items-center">
                    <div className="contents md:flex md:items-center md:gap-4">
                      <button onClick={() => shop.navigate('product', { id: l.productId })} className="row-span-2 md:row-span-1">
                        <img src={l.product.image} alt="" className="h-[88px] w-[88px] rounded-2xl object-cover md:h-24 md:w-24" />
                      </button>
                      <div className="min-w-0">
                        <button onClick={() => shop.navigate('product', { id: l.productId })} className="text-left font-bold hover:text-pink">{l.product.name}</button>
                        {l.variant && <p className="text-sm text-plum-soft">Colour: {l.variant}</p>}
                        <p className="text-sm text-plum-soft md:hidden">{rs(l.product.price)} each</p>
                        <button onClick={() => shop.removeLine(l.key)} className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-plum-soft hover:text-danger"><Trash2 className="h-3.5 w-3.5" /> Remove</button>
                      </div>
                    </div>
                    <span className="hidden font-semibold md:block">{rs(l.product.price)}</span>
                    <div className="col-start-2 flex items-center justify-between md:col-start-auto md:block">
                      <div className="inline-flex h-10 items-center rounded-full border-2 border-line bg-white">
                        <button onClick={() => shop.setQty(l.key, l.qty - 1)} className="grid h-9 w-9 place-items-center hover:text-pink" aria-label="Decrease"><Minus className="h-3.5 w-3.5" /></button>
                        <span className="w-6 text-center text-sm font-extrabold tabular-nums">{l.qty}</span>
                        <button onClick={() => shop.setQty(l.key, l.qty + 1)} className="grid h-9 w-9 place-items-center hover:text-pink" aria-label="Increase"><Plus className="h-3.5 w-3.5" /></button>
                      </div>
                      <span className="font-extrabold md:hidden">{rs(l.product.price * l.qty)}</span>
                    </div>
                    <span className="hidden text-right font-extrabold md:block">{rs(l.product.price * l.qty)}</span>
                  </li>
                ))}
              </ul>
              <button onClick={() => shop.navigate('shop')} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-purple hover:underline"><ArrowLeft className="h-4 w-4" /> Continue Shopping</button>
            </div>

            <aside className="rounded-[28px] bg-white p-6 lg:sticky lg:top-24">
              <h2 className="font-display text-2xl font-semibold">Order Summary</h2>
              <div className="mt-5">
                <label className="text-sm font-bold">Coupon code</label>
                {shop.coupon ? (
                  <>
                  <div className="mt-2 flex items-center justify-between rounded-2xl bg-mint/30 px-4 py-3 text-sm">
                    <span className="flex items-center gap-2 font-bold"><Tag className="h-4 w-4" /> {shop.coupon} · {COUPONS[shop.coupon]?.label}</span>
                    <button onClick={() => shop.applyCoupon(null)} className="font-bold text-plum-soft hover:text-danger">Remove</button>
                  </div>
                  {t.couponError && <p className="mt-1.5 text-xs font-semibold text-warning">{t.couponError}</p>}
                  </>
                ) : (
                  <>
                    <div className="mt-2 flex gap-2">
                      <input value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && apply()} placeholder="e.g. CUTE10" className={`h-11 min-w-0 flex-1 rounded-full border-2 bg-cream px-4 text-sm uppercase outline-none focus:border-pink ${codeError ? 'border-danger' : 'border-line'}`} />
                      <Button variant="secondary" size="sm" className="h-11" onClick={apply}>Apply</Button>
                    </div>
                    {codeError && <p className="mt-1.5 text-xs font-semibold text-danger">{codeError}</p>}
                  </>
                )}
              </div>
              <dl className="mt-6 space-y-3 text-[15px]">
                <div className="flex justify-between"><dt className="text-plum-soft">Subtotal</dt><dd className="font-bold">{rs(t.subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-plum-soft">Discount</dt><dd className="font-bold text-success">{t.discount ? `− ${rs(t.discount)}` : rs(0)}</dd></div>
                <div className="flex justify-between"><dt className="text-plum-soft">Delivery</dt><dd className="font-bold">{t.delivery ? rs(t.delivery) : 'Free'}</dd></div>
                <div className="flex items-baseline justify-between border-t border-line pt-4"><dt className="font-display text-lg font-semibold">Total</dt><dd className="text-2xl font-extrabold text-pink">{rs(t.total)}</dd></div>
              </dl>
              <Button size="lg" className="mt-6 w-full" onClick={() => shop.navigate('checkout')}>Proceed to Checkout</Button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-plum-soft"><Lock className="h-3.5 w-3.5" /> No account needed · Cash on Delivery available</p>
            </aside>
          </div>
        )}
      </div>
    </SiteShell>
  )
}

export const args = {
  state: 'default',
}

export const argTypes = {
  state: { control: 'radio', options: ['default', 'empty'] },
}
