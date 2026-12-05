import React, { useEffect, useMemo, useState } from 'react'
import { Copy, Info, Pencil, Plus, Shuffle, TicketPercent, Trash2 } from 'lucide-react'
import { AdminShell, AdminBtn, AInput, Modal, Panel, StatusBadge, Th, Td, Toggle } from '../shared/admin/AdminShell'
import { ATextarea, ConfirmDialog, EmptyState, FilterBar, StatCard, Tabs, TableSkeleton } from '../shared/admin/kit'
import { Coupon, couponLabel, couponState, CouponState, fmtIso, isoToday } from '../shared/admin/data'
import { products, rs } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>
type Filter = 'All' | CouponState
type Draft = { original?: string; code: string; type: Coupon['type']; value: string; min: string; expires: string; limit: string; active: boolean; note: string; used: number }

const blank: Draft = { code: '', type: 'Percentage', value: '', min: '', expires: '', limit: '', active: true, note: '', used: 0 }
const toDraft = (c: Coupon): Draft => ({ original: c.code, code: c.code, type: c.type, value: String(c.value), min: c.min ? String(c.min) : '', expires: c.expires, limit: c.limit ? String(c.limit) : '', active: c.active, note: c.note ?? '', used: c.used })
const WORDS = ['CUTE', 'LOVELY', 'BESTIE', 'SWEET', 'HAPPY', 'BUNNY', 'SPARKLE']

export default function Discounts(props: Props) {
  const { state } = { ...args, ...props }
  const shop = useShop()
  const [filter, setFilter] = useState<Filter>('All')
  const [q, setQ] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [removing, setRemoving] = useState<Coupon | null>(null)
  const [loading, setLoading] = useState(state === 'loading')
  useEffect(() => {
    setLoading(state === 'loading')
    if (state !== 'loading') return
    const t = setTimeout(() => setLoading(false), 1200)
    return () => clearTimeout(t)
  }, [state])

  const list = useMemo(() => shop.coupons.filter((c) =>
    (filter === 'All' || couponState(c) === filter) &&
    (!q || `${c.code} ${c.note ?? ''}`.toLowerCase().includes(q.toLowerCase())),
  ), [shop.coupons, filter, q])
  const count = (f: Filter) => (f === 'All' ? shop.coupons.length : shop.coupons.filter((c) => couponState(c) === f).length)
  const live = shop.coupons.filter((c) => couponState(c) === 'Active')
  const soon = live.filter((c) => c.expires && (+new Date(c.expires) - Date.now()) / 864e5 <= 14)
  const onSale = products.filter((p) => p.original && p.original > p.price)

  const setAll = (next: Coupon[]) => shop.update({ coupons: next })
  const toggle = (c: Coupon, v: boolean) => { setAll(shop.coupons.map((x) => (x.code === c.code ? { ...x, active: v } : x))); shop.toast(v ? `${c.code} switched on` : `${c.code} paused`) }
  const copy = (code: string) => { navigator.clipboard?.writeText(code).catch(() => {}); shop.toast(`${code} copied`) }

  const open = (c?: Coupon) => { setErrors({}); setDraft(c ? toDraft(c) : { ...blank }) }
  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d))
  const generate = () => {
    let code = ''
    do code = `${WORDS[Math.floor(Math.random() * WORDS.length)]}${Math.floor(10 + Math.random() * 90)}`
    while (shop.coupons.some((c) => c.code === code))
    set({ code })
  }

  const save = () => {
    if (!draft) return
    const e: Record<string, string> = {}
    const code = draft.code.trim().toUpperCase()
    const value = Number(draft.value)
    const min = draft.min ? Number(draft.min) : 0
    const limit = draft.limit ? Number(draft.limit) : 0
    if (!/^[A-Z0-9]{3,20}$/.test(code)) e.code = 'Use 3–20 letters or numbers, no spaces.'
    else if (shop.coupons.some((c) => c.code === code && c.code !== draft.original)) e.code = 'This code already exists.'
    if (!(value > 0)) e.value = 'Enter a discount greater than 0.'
    else if (draft.type === 'Percentage' && (value > 90 || !Number.isInteger(value))) e.value = 'Use a whole number from 1 to 90.'
    else if (draft.type === 'Fixed' && min && value >= min) e.value = 'The discount should be less than the minimum order.'
    if (min < 0 || Number.isNaN(min)) e.min = 'Minimum order can’t be negative.'
    if (limit < 0 || !Number.isInteger(limit)) e.limit = 'Use a whole number, or leave empty for unlimited.'
    else if (limit && limit < draft.used) e.limit = `Already used ${draft.used} times. Set ${draft.used} or more.`
    if (draft.expires && !draft.original && draft.expires < isoToday()) e.expires = 'Choose today or a future date.'
    setErrors(e)
    if (Object.keys(e).length) return
    const coupon: Coupon = { code, type: draft.type, value, min, expires: draft.expires, limit, active: draft.active, used: draft.used, note: draft.note.trim() || undefined }
    setAll(draft.original ? shop.coupons.map((c) => (c.code === draft.original ? coupon : c)) : [coupon, ...shop.coupons])
    shop.toast(draft.original ? `${code} saved` : `${code} created`)
    setDraft(null)
  }

  const preview = draft && Number(draft.value) > 0
    ? `Customers get ${couponLabel({ type: draft.type, value: Number(draft.value) })}${Number(draft.min) ? ` on orders of ${rs(Number(draft.min))} or more` : ' any order'}${draft.expires ? `, until ${fmtIso(draft.expires)}` : ''}${Number(draft.limit) ? `. Can be used ${Number(draft.limit)} times in total` : ''}.`
    : 'Fill in the discount to see how it reads to customers.'

  return (
    <AdminShell active="discounts" title="Discounts & Coupons" subtitle="Codes customers enter in their bag or at checkout" actions={<AdminBtn onClick={() => open()}><Plus className="h-4 w-4" /> Create Coupon</AdminBtn>}>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Active codes" value={String(live.length)} note={`${shop.coupons.length} codes in total`} onClick={() => setFilter('Active')} />
        <StatCard label="Times used" value={shop.coupons.reduce((t, c) => t + c.used, 0).toLocaleString('en-LK')} note="All codes, all time" />
        <StatCard label="Expiring in 14 days" value={String(soon.length)} note={soon.map((c) => c.code).join(', ') || 'None'} tone={soon.length ? 'alert' : undefined} />
        <StatCard label="Products on sale" value={String(onSale.length)} note="Set with Original price on a product" onClick={() => shop.navigate('products')} />
      </div>

      <Tabs<Filter> value={filter} onChange={setFilter} tabs={(['All', 'Active', 'Inactive', 'Expired', 'Used up'] as Filter[]).map((f) => ({ id: f, label: f, count: count(f) }))} />

      <Panel pad={false}>
        <FilterBar search={q} onSearch={setQ} placeholder="Search code or note" />
        {loading ? <TableSkeleton rows={5} cols={6} /> : list.length === 0 ? (
          <EmptyState icon={TicketPercent} title={shop.coupons.length ? 'No coupons match' : 'No coupons yet'} action={shop.coupons.length ? <AdminBtn variant="outline" onClick={() => { setQ(''); setFilter('All') }}>Clear filters</AdminBtn> : <AdminBtn onClick={() => open()}><Plus className="h-4 w-4" /> Create Coupon</AdminBtn>}>
            {shop.coupons.length ? 'Try a different search or tab.' : 'Create a code to share on Instagram, TikTok or with your newsletter.'}
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-cream/40"><tr><Th>Code</Th><Th>Discount</Th><Th className="text-right">Min. order</Th><Th>Usage</Th><Th>Expires</Th><Th>Status</Th><Th>On</Th><Th className="text-right"><span className="sr-only">Actions</span></Th></tr></thead>
              <tbody>
                {list.map((c) => {
                  const st = couponState(c)
                  const pct = c.limit ? Math.min(100, Math.round((c.used / c.limit) * 100)) : 0
                  return (
                    <tr key={c.code} className="border-b border-line last:border-0 hover:bg-cream/40">
                      <Td>
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => open(c)} className="rounded-md border border-dashed border-pink/50 bg-blush-soft/50 px-2 py-0.5 font-mono text-sm font-bold text-pink-deep hover:bg-blush-soft">{c.code}</button>
                          <button onClick={() => copy(c.code)} className="grid h-7 w-7 place-items-center rounded-md text-plum-soft hover:bg-cream hover:text-plum" aria-label={`Copy ${c.code}`}><Copy className="h-3.5 w-3.5" /></button>
                        </div>
                        {c.note && <div className="mt-0.5 max-w-[220px] truncate text-xs text-plum-soft">{c.note}</div>}
                      </Td>
                      <Td className="font-bold">{couponLabel(c)}</Td>
                      <Td className="text-right text-plum-soft">{c.min ? rs(c.min) : 'None'}</Td>
                      <Td>
                        <div className="w-32">
                          <div className="flex justify-between text-xs"><b>{c.used}</b><span className="text-plum-soft">{c.limit ? `of ${c.limit}` : 'no limit'}</span></div>
                          {c.limit > 0 && <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-plum/10"><div className={`h-full rounded-full ${pct >= 100 ? 'bg-[#B4451F]' : pct >= 80 ? 'bg-warning' : 'bg-purple'}`} style={{ width: `${pct}%` }} /></div>}
                        </div>
                      </Td>
                      <Td className={st === 'Expired' ? 'text-plum-soft line-through' : 'text-plum-soft'}>{fmtIso(c.expires)}</Td>
                      <Td><StatusBadge status={st} /></Td>
                      <Td><Toggle on={c.active} onChange={(v) => toggle(c, v)} label={`${c.code} on`} /></Td>
                      <Td className="text-right">
                        <div className="inline-flex gap-1">
                          <button onClick={() => open(c)} className="grid h-8 w-8 place-items-center rounded-md text-plum-soft hover:bg-cream hover:text-plum" aria-label={`Edit ${c.code}`}><Pencil className="h-4 w-4" /></button>
                          <button onClick={() => setRemoving(c)} className="grid h-8 w-8 place-items-center rounded-md text-plum-soft hover:bg-[#FFF2F4] hover:text-danger" aria-label={`Delete ${c.code}`}><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </Td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="mt-4 flex gap-2 rounded-2xl bg-lavender/20 p-4 text-sm text-plum">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-purple" />
        <p>One code per order. Discounts apply to the product subtotal, not delivery. For a sale price on a single product, set its <button onClick={() => shop.navigate('products')} className="font-bold text-purple hover:underline">Original price</button> in the product editor instead.</p>
      </div>

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.original ? `Edit ${draft.original}` : 'Create coupon'}
        width="max-w-xl"
        footer={<><AdminBtn variant="ghost" onClick={() => setDraft(null)}>Cancel</AdminBtn><AdminBtn onClick={save}>{draft?.original ? 'Save coupon' : 'Create coupon'}</AdminBtn></>}
      >
        {draft && (
          <div className="space-y-4">
            <div>
              <span className="mb-1 block text-xs font-bold text-plum-soft">Coupon code *</span>
              <div className="flex gap-2">
                <input value={draft.code} onChange={(e) => set({ code: e.target.value.toUpperCase().replace(/\s/g, '') })} placeholder="e.g. CUTE10" maxLength={20} aria-invalid={!!errors.code} aria-label="Coupon code" className="h-10 min-w-0 flex-1 rounded-lg border border-line px-3 font-mono text-sm font-bold uppercase outline-none focus:border-pink focus:ring-2 focus:ring-pink/10" autoFocus />
                <AdminBtn type="button" variant="outline" className="h-10" onClick={generate}><Shuffle className="h-4 w-4" /> Generate</AdminBtn>
              </div>
              {errors.code && <p className="mt-1 text-xs font-bold text-danger">{errors.code}</p>}
              {draft.original && draft.used > 0 && draft.code !== draft.original && <p className="mt-1 text-xs font-bold text-warning">Anyone who saved “{draft.original}” won’t be able to use it after you rename it.</p>}
            </div>

            <fieldset>
              <legend className="mb-1 text-xs font-bold text-plum-soft">Discount type</legend>
              <div className="grid grid-cols-2 gap-2">
                {(['Percentage', 'Fixed'] as const).map((t) => (
                  <label key={t} className={`cursor-pointer rounded-xl border p-3 text-sm transition-colors duration-150 ${draft.type === t ? 'border-pink bg-blush-soft/60' : 'border-line hover:border-plum/20'}`}>
                    <input type="radio" name="ctype" className="sr-only" checked={draft.type === t} onChange={() => set({ type: t })} />
                    <b className="block">{t === 'Percentage' ? 'Percentage off' : 'Fixed amount off'}</b>
                    <span className="text-xs text-plum-soft">{t === 'Percentage' ? 'e.g. 10% off the bag' : 'e.g. Rs. 300 off the bag'}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field err={errors.value}><AInput label={draft.type === 'Percentage' ? 'Discount (%) *' : 'Discount (Rs.) *'} inputMode="numeric" value={draft.value} onChange={(e) => set({ value: e.target.value.replace(/[^\d]/g, '') })} placeholder={draft.type === 'Percentage' ? '10' : '300'} aria-invalid={!!errors.value} /></Field>
              <Field err={errors.min}><AInput label="Minimum order (Rs.)" inputMode="numeric" value={draft.min} onChange={(e) => set({ min: e.target.value.replace(/[^\d]/g, '') })} placeholder="No minimum" /></Field>
              <Field err={errors.expires}><AInput label="Expiry date" type="date" value={draft.expires} min={draft.original ? undefined : isoToday()} onChange={(e) => set({ expires: e.target.value })} /></Field>
              <Field err={errors.limit}><AInput label="Total usage limit" inputMode="numeric" value={draft.limit} onChange={(e) => set({ limit: e.target.value.replace(/[^\d]/g, '') })} placeholder="Unlimited" /></Field>
            </div>
            <ATextarea label="Internal note" rows={2} value={draft.note} onChange={(e) => set({ note: e.target.value })} placeholder="Where is this code shared? Not shown to customers." />

            <div className="flex items-center justify-between rounded-xl bg-cream/70 px-4 py-3 text-sm">
              <span><b>Active</b><span className="block text-xs text-plum-soft">Switch off to pause the code without deleting it.</span></span>
              <Toggle on={draft.active} onChange={(v) => set({ active: v })} label="Active" />
            </div>
            <p className="rounded-xl border border-dashed border-pink/40 bg-blush-soft/30 p-3 text-sm"><b className="text-pink-deep">{draft.code || 'CODE'}</b> · {preview}</p>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!removing} onClose={() => setRemoving(null)} title={`Delete ${removing?.code}?`} confirmLabel="Delete coupon" onConfirm={() => { if (!removing) return; setAll(shop.coupons.filter((c) => c.code !== removing.code)); shop.toast(`${removing.code} deleted`) }}>
        Customers won’t be able to use this code any more. Orders that already used it keep their discount.{removing && removing.used > 0 && <> It has been used <b className="text-plum">{removing.used} times</b>. To keep that history, switch it off instead.</>}
      </ConfirmDialog>
    </AdminShell>
  )
}

function Field({ err, children }: { err?: string; children: React.ReactNode }) {
  return <div>{children}{err && <p className="mt-1 text-xs font-bold text-danger">{err}</p>}</div>
}

export const args = {
  state: 'ready',
}

export const argTypes = {
  state: { control: 'radio', options: ['ready', 'loading'] },
}
