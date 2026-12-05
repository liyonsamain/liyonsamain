import React, { useState } from 'react'
import { ArrowLeft, Banknote, CreditCard, Lock, ShieldCheck, Truck } from 'lucide-react'
import { Logo, Button, Field, PlaceholderNote } from '../shared/components/ui'
import { rs } from '../shared/data/catalog'
import { cartTotals, useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function Checkout(props: Props) {
  const { state, payment: initialPayment } = { ...args, ...props }
  const shop = useShop()
  const t = cartTotals(shop.cart.length ? shop.cart : DEMO_CART, shop.coupon)
  const [payment, setPayment] = useState(initialPayment)
  const [form, setForm] = useState({ name: 'Sanduni Perera', phone: '077 123 4567', email: '', address: '24/3, Temple Road', city: 'Nugegoda', district: 'Colombo', notes: '' })
  const [errors, setErrors] = useState<Record<string, string>>(state === 'errors' ? { name: 'Please enter your full name', phone: 'Enter a valid Sri Lankan mobile number (e.g. 077 123 4567)', address: 'Please enter your delivery address' } : {})
  const [placing, setPlacing] = useState(state === 'placing')
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [k]: e.target.value })
    if (errors[k]) setErrors({ ...errors, [k]: '' })
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (form.name.trim().length < 3) er.name = 'Please enter your full name'
    if (!/^0?7\d[\s-]?\d{3}[\s-]?\d{4}$/.test(form.phone.trim())) er.phone = 'Enter a valid Sri Lankan mobile number (e.g. 077 123 4567)'
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'That email doesn’t look right'
    if (form.address.trim().length < 5) er.address = 'Please enter your delivery address'
    if (!form.city.trim()) er.city = 'Please enter your city'
    setErrors(er)
    if (Object.keys(er).length) return
    setPlacing(true)
    setTimeout(() => {
      const pay = payment === 'cod' ? 'Cash on Delivery' : 'Online Payment'
      const number = shop.placeOrder({ name: form.name, phone: form.phone, address: `${form.address}, ${form.city}, ${form.district}`, payment: pay })
      shop.navigate('confirmation', { order: number, name: form.name, payment: pay })
    }, 700)
  }

  return (
    <div className="min-h-full bg-cream text-plum">
      <header className="border-b border-line bg-cream">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6">
          <button onClick={() => shop.navigate('cart')} className="inline-flex items-center gap-1.5 text-sm font-bold text-plum-soft hover:text-pink"><ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Back to bag</span></button>
          <Logo onClick={() => shop.navigate('home')} />
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-success"><Lock className="h-4 w-4" /> <span className="hidden sm:inline">Secure checkout</span></span>
        </div>
      </header>

      <form onSubmit={submit} noValidate className="mx-auto grid max-w-[1200px] items-start gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_400px] lg:gap-12 lg:py-12">
        <div className="min-w-0 space-y-6">
          <div>
            <h1 className="font-display text-4xl font-semibold">Checkout</h1>
            <p className="mt-1 text-plum-soft">No account needed — just your delivery details.</p>
          </div>

          <Section n={1} title="Your details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" value={form.name} onChange={set('name')} error={errors.name} autoComplete="name" className="sm:col-span-2" />
              <Field label="Mobile number" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} hint="We’ll call or WhatsApp to confirm your order" autoComplete="tel" />
              <Field label="Email address" optional type="email" value={form.email} onChange={set('email')} error={errors.email} placeholder="For your order receipt" autoComplete="email" />
            </div>
          </Section>

          <Section n={2} title="Delivery address">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Address" value={form.address} onChange={set('address')} error={errors.address} placeholder="House no., street" className="sm:col-span-2" autoComplete="street-address" />
              <Field label="City" value={form.city} onChange={set('city')} error={errors.city} />
              <label className="block">
                <span className="mb-1.5 block text-sm font-bold">District</span>
                <select value={form.district} onChange={set('district')} className="h-12 w-full rounded-2xl border-2 border-line bg-white px-4 text-[15px] outline-none focus:border-pink">
                  {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
                </select>
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1.5 flex justify-between text-sm font-bold">Delivery instructions <span className="text-xs font-semibold text-plum-soft">Optional</span></span>
                <textarea value={form.notes} onChange={set('notes')} rows={2} placeholder="Landmark, gate colour, best time to call…" className="w-full rounded-2xl border-2 border-line bg-white px-4 py-3 text-[15px] outline-none placeholder:text-plum/35 focus:border-pink" />
              </label>
            </div>
          </Section>

          <Section n={3} title="Delivery">
            <label className="flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-pink bg-blush-soft/50 p-4">
              <span className="grid h-5 w-5 place-items-center rounded-full border-2 border-pink"><span className="h-2.5 w-2.5 rounded-full bg-pink" /></span>
              <Truck className="h-5 w-5 text-purple" />
              <div className="flex-1">
                <p className="font-bold">Standard Delivery</p>
                <p className="text-sm text-plum-soft">Estimated delivery time is set by the store · island-wide</p>
              </div>
              <span className="font-extrabold">{t.delivery ? rs(t.delivery) : 'Free'}</span>
            </label>
          </Section>

          <Section n={4} title="Payment">
            <div className="grid gap-3 sm:grid-cols-2">
              {([['cod', 'Cash on Delivery', 'Pay when your parcel arrives', Banknote], ['online', 'Online Payment', 'Card or bank — coming soon', CreditCard]] as const).map(([id, l, d, Icon]) => (
                <button type="button" key={id} onClick={() => setPayment(id)} className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition-[border-color,background-color] duration-150 ${payment === id ? 'border-pink bg-blush-soft/50' : 'border-line bg-white hover:border-blush'}`}>
                  <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${payment === id ? 'border-pink' : 'border-plum/25'}`}>{payment === id && <span className="h-2.5 w-2.5 rounded-full bg-pink" />}</span>
                  <div><p className="flex items-center gap-2 font-bold"><Icon className="h-4 w-4 text-purple" /> {l}</p><p className="text-sm text-plum-soft">{d}</p></div>
                </button>
              ))}
            </div>
            {payment === 'online' && (
              <div className="mt-4 rounded-2xl border-2 border-dashed border-lavender bg-white p-5">
                <p className="flex items-center gap-2 font-bold"><ShieldCheck className="h-5 w-5 text-purple" /> Secure payment gateway</p>
                <p className="mt-1 text-sm text-plum-soft">You’ll be redirected to a secure Sri Lankan payment page to complete your payment.</p>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {['Card', 'Bank', 'Wallet'].map((x) => <div key={x} className="grid h-12 place-items-center rounded-xl bg-cream text-xs font-bold text-plum-soft">{x}</div>)}
                </div>
                <div className="mt-4"><PlaceholderNote>Payment provider not yet connected. This area will hold the gateway’s hosted form or redirect.</PlaceholderNote></div>
              </div>
            )}
          </Section>
        </div>

        <aside className="rounded-[28px] bg-white p-6 lg:sticky lg:top-8">
          <h2 className="font-display text-2xl font-semibold">Order Summary</h2>
          <ul className="mt-5 space-y-4">
            {t.lines.map((l) => (
              <li key={l.key} className="flex items-center gap-3">
                <div className="relative shrink-0">
                  <img src={l.product.image} alt="" className="h-16 w-16 rounded-2xl object-cover" />
                  <span className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-plum text-xs font-extrabold text-white">{l.qty}</span>
                </div>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{l.product.name}</p>{l.variant && <p className="text-xs text-plum-soft">{l.variant}</p>}</div>
                <span className="text-sm font-bold">{rs(l.product.price * l.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-6 space-y-2.5 border-t border-line pt-5 text-[15px]">
            <div className="flex justify-between"><dt className="text-plum-soft">Subtotal</dt><dd className="font-bold">{rs(t.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-plum-soft">Delivery fee</dt><dd className="font-bold">{t.delivery ? rs(t.delivery) : 'Free'}</dd></div>
            <div className="flex justify-between"><dt className="text-plum-soft">Discount</dt><dd className="font-bold text-success">{t.discount ? `− ${rs(t.discount)}` : rs(0)}</dd></div>
            <div className="flex items-baseline justify-between border-t border-line pt-4"><dt className="font-display text-lg font-semibold">Grand total</dt><dd className="text-2xl font-extrabold text-pink">{rs(t.total)}</dd></div>
          </dl>
          <Button type="submit" size="lg" className="mt-6 w-full" disabled={placing}>{placing ? 'Placing your order…' : `Place Order · ${rs(t.total)}`}</Button>
          <p className="mt-4 text-xs leading-relaxed text-plum-soft">We’ll send an order confirmation by SMS{form.email ? ' and email' : ''}, and may call to confirm before dispatch. Your details are used only to deliver this order — see our <button type="button" onClick={() => shop.navigate('policy', { doc: 'privacy' })} className="font-bold text-purple underline">Privacy Policy</button>.</p>
        </aside>
      </form>
    </div>
  )
}

export const args = {
  state: 'default',
  payment: 'cod',
}

export const argTypes = {
  state: { control: 'select', options: ['default', 'errors', 'placing'] },
  payment: { control: 'radio', options: ['cod', 'online'] },
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[28px] bg-white p-5 sm:p-7">
      <h2 className="mb-5 flex items-center gap-3 font-display text-xl font-semibold">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-pink text-sm font-bold text-white">{n}</span>{title}
      </h2>
      {children}
    </section>
  )
}

const DEMO_CART = [
  { key: 'satin-scrunchie|Pastel mix', productId: 'satin-scrunchie', variant: 'Pastel mix', qty: 2 },
  { key: 'mini-plush-keychain|', productId: 'mini-plush-keychain', qty: 1 },
]

const DISTRICTS = ['Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota', 'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale', 'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya']
