import React, { useEffect, useState } from 'react'
import { CreditCard, Eye, EyeOff, Info, KeyRound, LogOut, Wallet } from 'lucide-react'
import { AdminShell, AdminBtn, AInput, Panel, StatusBadge, Toggle } from '../shared/admin/AdminShell'
import { ATextarea, ConfirmDialog, ImageUpload, Tabs } from '../shared/admin/kit'
import { Settings as SettingsT } from '../shared/admin/content'
import { rs } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>
type Tab = 'store' | 'contact' | 'delivery' | 'payments' | 'orders' | 'inventory' | 'profile'

const TABS: { id: Tab; label: string }[] = [
  { id: 'store', label: 'Store' },
  { id: 'contact', label: 'Contact & social' },
  { id: 'delivery', label: 'Delivery' },
  { id: 'payments', label: 'Payments' },
  { id: 'orders', label: 'Orders' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'profile', label: 'Admin profile' },
]
const TAB_OF: Record<string, Tab> = { name: 'store', orderPrefix: 'store', email: 'contact', phone: 'contact', whatsapp: 'contact', instagram: 'contact', tiktok: 'contact', facebook: 'contact', fee: 'delivery', freeOver: 'delivery', courierCost: 'delivery', payment: 'payments', codMax: 'payments', cancel: 'orders', notifyEmail: 'orders', lowStock: 'inventory', pName: 'profile', pEmail: 'profile' }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const placeholderPhone = (s: string) => /X/i.test(s)

export default function Settings(props: Props) {
  const { tab: initialTab } = { ...args, ...props }
  const shop = useShop()
  const [tab, setTab] = useState<Tab>(initialTab as Tab)
  const [d, setD] = useState<SettingsT>(shop.settings)
  const [errors, setErrors] = useState<Record<string, string>>({})
  useEffect(() => setTab(TABS.some((t) => t.id === initialTab) ? (initialTab as Tab) : 'store'), [initialTab])
  const dirty = JSON.stringify(d) !== JSON.stringify(shop.settings)

  const set = <K extends keyof SettingsT>(k: K, patch: Partial<SettingsT[K]>) => setD((s) => ({ ...s, [k]: { ...s[k], ...patch } }))

  const save = () => {
    const e: Record<string, string> = {}
    if (!d.store.name.trim()) e.name = 'Enter the store name.'
    if (!/^[A-Z]{1,5}-?$/.test(d.store.orderPrefix)) e.orderPrefix = 'Use 1–5 capital letters, optionally ending with “-”, e.g. LY-.'
    if (d.contact.email && !EMAIL.test(d.contact.email)) e.email = 'Enter a valid email.'
    for (const k of ['phone', 'whatsapp'] as const) {
      const v = d.contact[k]
      if (v && !placeholderPhone(v) && v.replace(/\D/g, '').length < 9) e[k] = 'Enter a full number, e.g. 077 123 4567.'
    }
    for (const k of ['instagram', 'tiktok', 'facebook'] as const) if (d.contact[k] && !/^https:\/\/\S+\.\S+/.test(d.contact[k])) e[k] = 'Paste the full link, starting with https://'
    if (!(d.delivery.fee >= 0)) e.fee = 'Delivery charge can’t be negative.'
    if (d.delivery.freeOver && d.delivery.freeOver <= d.delivery.fee) e.freeOver = 'Free delivery should start above the delivery charge, or set 0 to turn it off.'
    if (!(d.delivery.courierCost >= 0)) e.courierCost = 'Courier cost can’t be negative.'
    if (!d.payments.cod && !d.payments.online) e.payment = 'Keep at least one payment method on, or customers can’t check out.'
    if (d.payments.cod && d.payments.codMax && d.payments.codMax < 1000) e.codMax = 'Set Rs. 1,000 or more, or 0 for no limit.'
    if (d.orders.cancelWindowHours < 0 || d.orders.cancelWindowHours > 72) e.cancel = 'Use 0 to 72 hours.'
    if (d.orders.notifyEmail && !EMAIL.test(d.orders.notifyEmail)) e.notifyEmail = 'Enter a valid email.'
    if (d.inventory.lowStock < 1 || d.inventory.lowStock > 100) e.lowStock = 'Use a number from 1 to 100.'
    if (!d.profile.name.trim()) e.pName = 'Enter your name.'
    if (!EMAIL.test(d.profile.email)) e.pEmail = 'Enter a valid email. You use it to sign in.'
    setErrors(e)
    const first = Object.keys(e)[0]
    if (first) { setTab(TAB_OF[first]); return }
    shop.update({ settings: d })
    shop.toast('Settings saved')
  }

  const tabErrors = (t: Tab) => Object.keys(errors).filter((k) => TAB_OF[k] === t).length

  return (
    <AdminShell
      active="settings"
      title={tab === 'profile' ? 'Admin Profile' : 'Settings'}
      subtitle={tab === 'profile' ? 'Your account details and password' : 'Store details, delivery, payments and stock rules'}
      actions={<>
        <AdminBtn variant="ghost" disabled={!dirty} onClick={() => { setD(shop.settings); setErrors({}) }}>Discard</AdminBtn>
        <AdminBtn disabled={!dirty} onClick={save}>Save settings</AdminBtn>
      </>}
    >
      <Tabs<Tab> value={tab} onChange={setTab} tabs={TABS.map((t) => ({ ...t, label: tabErrors(t.id) ? `${t.label} ⚠` : t.label }))} />
      {dirty && <div className="mb-4 rounded-xl border border-butter bg-[#FFFBE6] px-4 py-2.5 text-sm font-bold text-[#7A5A00]" role="status">You have unsaved changes.</div>}

      <div className="max-w-3xl space-y-5">
        {tab === 'store' && (
          <Panel title="Store details">
            <div className="grid gap-4 sm:grid-cols-2">
              <F err={errors.name}><AInput label="Store name *" value={d.store.name} onChange={(e) => set('store', { name: e.target.value })} /></F>
              <AInput label="Tagline" value={d.store.tagline} onChange={(e) => set('store', { tagline: e.target.value })} />
              <div className="sm:col-span-2">
                <span className="mb-1 block text-xs font-bold text-plum-soft">Logo</span>
                <div className="grid gap-4 sm:grid-cols-[1fr_1fr]">
                  <ImageUpload images={d.store.logo ? [d.store.logo] : []} onChange={(imgs) => set('store', { logo: imgs[0] ?? '' })} multiple={false} hint="PNG with transparent background, at least 400 px wide." />
                  <div className="grid place-items-center rounded-xl bg-cream p-4">
                    {d.store.logo ? <img src={d.store.logo} alt="Logo preview" className="max-h-16 object-contain" /> : <span className="font-display text-3xl font-semibold text-pink">{d.store.name || 'LIYONSA'} ♡</span>}
                    <span className="mt-1 text-[11px] text-plum-soft">{d.store.logo ? 'Uploaded logo' : 'Text logo is used until you upload one'}</span>
                  </div>
                </div>
              </div>
              <div>
                <span className="mb-1 block text-xs font-bold text-plum-soft">Currency</span>
                <div className="flex h-10 items-center justify-between rounded-lg border border-line bg-cream/50 px-3 text-sm"><b>Sri Lankan Rupee (LKR)</b><span className="text-plum-soft">Rs. 1,250</span></div>
              </div>
              <F err={errors.orderPrefix}><AInput label="Order number prefix" value={d.store.orderPrefix} maxLength={6} onChange={(e) => set('store', { orderPrefix: e.target.value.toUpperCase() })} /><p className="mt-1 text-xs text-plum-soft">Next order: {d.store.orderPrefix}10437</p></F>
            </div>
          </Panel>
        )}

        {tab === 'contact' && (
          <>
            <Panel title="Customer contact">
              <Placeholder />
              <div className="grid gap-4 sm:grid-cols-2">
                <F err={errors.email}><AInput label="Support email" type="email" value={d.contact.email} onChange={(e) => set('contact', { email: e.target.value })} /></F>
                <F err={errors.phone}><AInput label="Phone" type="tel" value={d.contact.phone} onChange={(e) => set('contact', { phone: e.target.value })} /></F>
                <F err={errors.whatsapp}><AInput label="WhatsApp number" type="tel" value={d.contact.whatsapp} onChange={(e) => set('contact', { whatsapp: e.target.value })} /><p className="mt-1 text-xs text-plum-soft">Used for the WhatsApp button on Contact Us.</p></F>
                <AInput label="Support hours" value={d.contact.hours} onChange={(e) => set('contact', { hours: e.target.value })} />
                <ATextarea label="Business address" rows={2} value={d.contact.address} onChange={(e) => set('contact', { address: e.target.value })} className="sm:col-span-2" />
              </div>
            </Panel>
            <Panel title="Social media">
              <div className="grid gap-4">
                <F err={errors.instagram}><AInput label="Instagram" value={d.contact.instagram} onChange={(e) => set('contact', { instagram: e.target.value })} placeholder="https://instagram.com/…" /></F>
                <F err={errors.tiktok}><AInput label="TikTok" value={d.contact.tiktok} onChange={(e) => set('contact', { tiktok: e.target.value })} placeholder="https://tiktok.com/@…" /></F>
                <F err={errors.facebook}><AInput label="Facebook" value={d.contact.facebook} onChange={(e) => set('contact', { facebook: e.target.value })} placeholder="https://facebook.com/…" /></F>
              </div>
            </Panel>
          </>
        )}

        {tab === 'delivery' && (
          <>
            <Panel title="Delivery charges">
              <div className="grid gap-4 sm:grid-cols-2">
                <F err={errors.fee}><Money label="Standard delivery charge" value={d.delivery.fee} onChange={(v) => set('delivery', { fee: v })} /></F>
                <F err={errors.freeOver}><Money label="Free delivery on orders over" value={d.delivery.freeOver} onChange={(v) => set('delivery', { freeOver: v })} /><p className="mt-1 text-xs text-plum-soft">0 = no free delivery.</p></F>
              </div>
              <p className="mt-4 rounded-xl bg-cream/70 p-3 text-sm">Customers pay <b>{rs(d.delivery.fee)}</b> per order{d.delivery.freeOver ? <>, or <b>free</b> on orders of {rs(d.delivery.freeOver)} or more</> : ''}.</p>
            </Panel>
            <Panel title="Delivery times">
              <Placeholder text="Delivery times below are placeholders. Confirm them with your courier before going live; they appear at checkout and on the Delivery Information page." />
              <div className="grid gap-4">
                <AInput label="Colombo & suburbs" value={d.delivery.estimate} onChange={(e) => set('delivery', { estimate: e.target.value })} />
                <AInput label="Outstation" value={d.delivery.outstation} onChange={(e) => set('delivery', { outstation: e.target.value })} />
                <ATextarea label="Note shown at checkout" rows={2} value={d.delivery.note} onChange={(e) => set('delivery', { note: e.target.value })} />
              </div>
            </Panel>
            <Panel title="Your courier cost">
              <F err={errors.courierCost}><Money label="What the courier charges you per order" value={d.delivery.courierCost} onChange={(v) => set('delivery', { courierCost: v })} /></F>
              <p className="mt-2 text-xs text-plum-soft">Not shown to customers. Used to work out profit in Reports.</p>
            </Panel>
          </>
        )}

        {tab === 'payments' && (
          <>
            {errors.payment && <p className="rounded-xl bg-[#FFF2F4] px-4 py-3 text-sm font-bold text-danger" role="alert">{errors.payment}</p>}
            <Panel>
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-mint/50 text-success"><Wallet className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3"><b>Cash on Delivery</b><Toggle on={d.payments.cod} onChange={(v) => set('payments', { cod: v })} label="Cash on Delivery" /></div>
                  <p className="text-sm text-plum-soft">Customers pay the courier in cash when the parcel arrives.</p>
                  {d.payments.cod && <div className="mt-3 max-w-xs"><F err={errors.codMax}><Money label="Maximum COD order value" value={d.payments.codMax} onChange={(v) => set('payments', { codMax: v })} /><p className="mt-1 text-xs text-plum-soft">0 = no limit. Larger orders must pay online.</p></F></div>}
                </div>
              </div>
            </Panel>
            <Panel>
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-lavender/40 text-purple"><CreditCard className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3"><b>Online payment</b><Toggle on={d.payments.online} onChange={(v) => set('payments', { online: v })} label="Online payment" /></div>
                  <p className="text-sm text-plum-soft">Card and wallet payments through a Sri Lankan payment gateway.</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-sm"><span className="text-plum-soft">Gateway:</span><StatusBadge status="Inactive" /><span className="text-plum-soft">Not connected</span></div>
                  <div className="mt-3 max-w-sm"><AInput label="Gateway name (for your reference)" value={d.payments.onlineProvider} onChange={(e) => set('payments', { onlineProvider: e.target.value })} placeholder="Chosen when you integrate one" /></div>
                  <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-cream/70 p-3 text-xs text-plum-soft"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Connecting a gateway needs a merchant account and developer integration. Until then, checkout shows online payment as a placeholder and no card details are collected.</p>
                </div>
              </div>
            </Panel>
          </>
        )}

        {tab === 'orders' && (
          <Panel title="Order rules">
            <div className="divide-y divide-line">
              <Row title="Guest checkout" text="Let customers order without creating an account. Recommended."><Toggle on={d.orders.guestCheckout} onChange={(v) => set('orders', { guestCheckout: v })} label="Guest checkout" /></Row>
              <Row title="Auto-confirm paid orders" text="Online orders that are paid skip “Pending” and go straight to “Confirmed”. COD orders still need you to confirm them."><Toggle on={d.orders.autoConfirmPaid} onChange={(v) => set('orders', { autoConfirmPaid: v })} label="Auto-confirm paid orders" /></Row>
              <Row title="WhatsApp alerts for new orders" text="Get a message on the store WhatsApp number for each new order."><Toggle on={d.orders.notifyWhatsapp} onChange={(v) => set('orders', { notifyWhatsapp: v })} label="WhatsApp alerts" /></Row>
            </div>
            <div className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
              <F err={errors.cancel}><AInput label="Customers can cancel within (hours)" inputMode="numeric" value={String(d.orders.cancelWindowHours)} onChange={(e) => set('orders', { cancelWindowHours: Number(e.target.value.replace(/\D/g, '') || 0) })} /><p className="mt-1 text-xs text-plum-soft">Only before the order is packed. 0 = they must contact you.</p></F>
              <F err={errors.notifyEmail}><AInput label="Send new-order emails to" type="email" value={d.orders.notifyEmail} onChange={(e) => set('orders', { notifyEmail: e.target.value })} /></F>
            </div>
          </Panel>
        )}

        {tab === 'inventory' && (
          <Panel title="Stock rules">
            <div className="max-w-xs"><F err={errors.lowStock}><AInput label="Low-stock threshold (units)" inputMode="numeric" value={String(d.inventory.lowStock)} onChange={(e) => set('inventory', { lowStock: Number(e.target.value.replace(/\D/g, '') || 0) })} /><p className="mt-1 text-xs text-plum-soft">Default for new products. Each product can override it.</p></F></div>
            <div className="mt-4 divide-y divide-line border-t border-line">
              <Row title="Hide out-of-stock products" text="Off: they stay visible with a “Sold out” label, so customers can wishlist them."><Toggle on={d.inventory.hideOutOfStock} onChange={(v) => set('inventory', { hideOutOfStock: v })} label="Hide out-of-stock products" /></Row>
              <Row title="Allow pre-orders when sold out" text="Customers can still order; you fulfil when stock arrives."><Toggle on={d.inventory.allowBackorders} onChange={(v) => set('inventory', { allowBackorders: v })} label="Allow pre-orders" /></Row>
            </div>
          </Panel>
        )}

        {tab === 'profile' && <Profile d={d} set={set} errors={errors} />}
      </div>

      <p className="mt-6 max-w-3xl text-xs text-plum-soft">In this prototype, settings are saved for this session. The stock alerts, delivery charge and profit report still use their built-in sample values (10 units, Rs. 400, Rs. 350 per order) until a backend connects these settings to them.</p>
    </AdminShell>
  )
}

function Profile({ d, set, errors }: { d: SettingsT; set: <K extends keyof SettingsT>(k: K, patch: Partial<SettingsT[K]>) => void; errors: Record<string, string> }) {
  const shop = useShop()
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [show, setShow] = useState(false)
  const [pwError, setPwError] = useState('')
  const [signOut, setSignOut] = useState(false)
  const rules = [
    { ok: pw.next.length >= 10, label: 'At least 10 characters' },
    { ok: /[A-Za-z]/.test(pw.next) && /\d/.test(pw.next), label: 'Letters and numbers' },
    { ok: !!pw.next && pw.next !== pw.current, label: 'Different from your current password' },
  ]
  const changePassword = (e: React.FormEvent) => {
    e.preventDefault()
    if (!pw.current) return setPwError('Enter your current password.')
    if (!rules.every((r) => r.ok)) return setPwError('Your new password doesn’t meet the rules below.')
    if (pw.next !== pw.confirm) return setPwError('The new passwords don’t match.')
    setPwError('')
    setPw({ current: '', next: '', confirm: '' })
    shop.toast('Password changed')
  }

  return (
    <>
      <Panel title="Your details">
        <div className="grid gap-5 sm:grid-cols-[140px_1fr]">
          <div>
            <span className="mb-1 block text-xs font-bold text-plum-soft">Photo</span>
            <ImageUpload images={d.profile.avatar ? [d.profile.avatar] : []} onChange={(imgs) => set('profile', { avatar: imgs[0] ?? '' })} multiple={false} hint="Square image." />
          </div>
          <div className="grid content-start gap-4 sm:grid-cols-2">
            <F err={errors.pName}><AInput label="Name *" value={d.profile.name} onChange={(e) => set('profile', { name: e.target.value })} /></F>
            <div><span className="mb-1 block text-xs font-bold text-plum-soft">Role</span><div className="flex h-10 items-center rounded-lg border border-line bg-cream/50 px-3 text-sm font-bold">{d.profile.role}</div></div>
            <F err={errors.pEmail}><AInput label="Sign-in email *" type="email" value={d.profile.email} onChange={(e) => set('profile', { email: e.target.value })} /></F>
            <AInput label="Mobile number" type="tel" value={d.profile.phone} onChange={(e) => set('profile', { phone: e.target.value })} />
          </div>
        </div>
        <p className="mt-4 text-xs text-plum-soft">Save with “Save settings” at the top.</p>
      </Panel>

      <Panel title="Change password">
        <form onSubmit={changePassword} className="space-y-4" noValidate>
          <AInput label="Current password" type={show ? 'text' : 'password'} autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <AInput label="New password" type={show ? 'text' : 'password'} autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
            <AInput label="Confirm new password" type={show ? 'text' : 'password'} autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </div>
          <ul className="space-y-1 text-xs">
            {rules.map((r) => <li key={r.label} className={r.ok ? 'font-bold text-success' : 'text-plum-soft'}>{r.ok ? '✓' : '○'} {r.label}</li>)}
            {pw.confirm && <li className={pw.next === pw.confirm ? 'font-bold text-success' : 'font-bold text-danger'}>{pw.next === pw.confirm ? '✓ Passwords match' : '✕ Passwords don’t match'}</li>}
          </ul>
          {pwError && <p className="rounded-lg bg-[#FFF2F4] px-3 py-2 text-sm font-bold text-danger" role="alert">{pwError}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={() => setShow(!show)} className="inline-flex items-center gap-1.5 text-sm font-bold text-purple hover:underline">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}{show ? 'Hide passwords' : 'Show passwords'}</button>
            <AdminBtn type="submit" variant="secondary"><KeyRound className="h-4 w-4" /> Update password</AdminBtn>
          </div>
        </form>
      </Panel>

      <Panel title="Session">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="text-plum-soft">Signed in as <b className="text-plum">{shop.settings.profile.email}</b> on this device.</span>
          <AdminBtn variant="outline" onClick={() => setSignOut(true)}><LogOut className="h-4 w-4" /> Sign out</AdminBtn>
        </div>
      </Panel>
      <ConfirmDialog open={signOut} onClose={() => setSignOut(false)} title="Sign out?" tone="primary" confirmLabel="Sign out" onConfirm={() => shop.toast('Signed out (prototype: no real session)')}>
        You’ll need your email and password to sign back in.
      </ConfirmDialog>
    </>
  )
}

function F({ err, children }: { err?: string; children: React.ReactNode }) {
  return <div>{children}{err && <p className="mt-1 text-xs font-bold text-danger">{err}</p>}</div>
}
function Money({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold text-plum-soft">{label}</span>
      <span className="flex h-10 items-center rounded-lg border border-line bg-white focus-within:border-pink focus-within:ring-2 focus-within:ring-pink/10">
        <span className="pl-3 text-sm text-plum-soft">Rs.</span>
        <input inputMode="numeric" value={String(value)} onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, '') || 0))} className="h-full min-w-0 flex-1 bg-transparent px-2 text-sm outline-none" />
      </span>
    </label>
  )
}
function Row({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return <div className="flex items-start justify-between gap-4 py-3.5"><span className="text-sm"><b className="block">{title}</b><span className="text-plum-soft">{text}</span></span>{children}</div>
}
function Placeholder({ text = 'These are placeholder contact details. Replace them with the real ones before the store goes live.' }: { text?: string }) {
  return <p className="mb-4 flex items-start gap-1.5 rounded-xl bg-butter/30 p-3 text-xs text-[#7A5A00]"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />{text}</p>
}

export const args = {
  tab: 'store',
}

export const argTypes = {
  tab: { control: 'select', options: ['store', 'contact', 'delivery', 'payments', 'orders', 'inventory', 'profile'] },
}
