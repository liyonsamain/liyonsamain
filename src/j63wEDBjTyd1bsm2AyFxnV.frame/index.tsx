import React, { useEffect, useMemo, useState } from 'react'
import { Mail, MapPin, Pencil, Phone, Plus, ReceiptText, Truck, User } from 'lucide-react'
import { AdminShell, AdminBtn, AInput, ASelect, Modal, Panel, StatusBadge, Th, Td, Toggle } from '../shared/admin/AdminShell'
import { ATextarea, EmptyState, FilterBar, Pagination, StatCard, TableSkeleton, usePagination } from '../shared/admin/kit'
import { purchaseTotal, Supplier, supplierSpend } from '../shared/admin/data'
import { rs } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>
type Draft = Omit<Supplier, 'id' | 'historic'> & { id?: string }

const blank: Draft = { name: '', contact: '', phone: '', email: '', address: '', notes: '', status: 'Active' }
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Suppliers(props: Props) {
  const { state } = { ...args, ...props }
  const shop = useShop()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('All statuses')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(state === 'loading')
  useEffect(() => {
    setLoading(state === 'loading')
    if (state !== 'loading') return
    const t = setTimeout(() => setLoading(false), 1200)
    return () => clearTimeout(t)
  }, [state])

  const stats = (s: Supplier) => {
    const pos = shop.purchases.filter((p) => p.supplier === s.id)
    return { spend: supplierSpend(s, shop.purchases), orders: pos.length, open: pos.filter((p) => p.status === 'Ordered').length, last: pos.find((p) => p.status !== 'Cancelled')?.date }
  }

  const list = useMemo(() => shop.suppliers.filter((s) =>
    (status === 'All statuses' || s.status === status) &&
    (!q || `${s.name} ${s.contact} ${s.phone} ${s.email} ${s.address}`.toLowerCase().includes(q.toLowerCase())),
  ), [shop.suppliers, q, status])
  const pager = usePagination(list, 10)

  const active = shop.suppliers.filter((s) => s.status === 'Active').length
  const totalSpend = shop.suppliers.reduce((t, s) => t + supplierSpend(s, shop.purchases), 0)
  const openPos = shop.purchases.filter((p) => p.status === 'Ordered')

  const open = (s?: Supplier) => { setErrors({}); setDraft(s ? { ...s } : { ...blank }) }
  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d))

  const save = () => {
    if (!draft) return
    const e: Record<string, string> = {}
    const name = draft.name.trim()
    if (!name) e.name = 'Enter the supplier’s business name.'
    else if (shop.suppliers.some((s) => s.name.toLowerCase() === name.toLowerCase() && s.id !== draft.id)) e.name = 'This supplier already exists.'
    if (!draft.phone.trim()) e.phone = 'Add a phone number so you can reach them.'
    else if (draft.phone.replace(/[^\d]/g, '').length < 9) e.phone = 'This phone number looks too short.'
    if (draft.email.trim() && !EMAIL.test(draft.email.trim())) e.email = 'Enter a valid email, or leave it empty.'
    setErrors(e)
    if (Object.keys(e).length) return
    shop.saveSupplier({ ...draft, name, email: draft.email.trim(), phone: draft.phone.trim() })
    shop.toast(draft.id ? `${name} updated` : `${name} added`)
    setDraft(null)
  }

  const editing = draft?.id ? shop.suppliers.find((s) => s.id === draft.id) : undefined
  const history = editing ? shop.purchases.filter((p) => p.supplier === editing.id) : []

  return (
    <AdminShell
      active="suppliers"
      title="Suppliers"
      subtitle={`${shop.suppliers.length} suppliers · ${active} active`}
      actions={<>
        <AdminBtn variant="outline" onClick={() => shop.navigate('purchases')}><ReceiptText className="h-4 w-4" /> Purchases</AdminBtn>
        <AdminBtn onClick={() => open()}><Plus className="h-4 w-4" /> Add Supplier</AdminBtn>
      </>}
    >
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Active suppliers" value={String(active)} note={`${shop.suppliers.length - active} inactive`} />
        <StatCard label="Total purchases (all time)" value={rs(totalSpend)} note="Received orders, incl. shipping" />
        <StatCard label="Open purchase orders" value={String(openPos.length)} note={openPos.length ? `${rs(openPos.reduce((t, p) => t + purchaseTotal(p), 0))} awaiting delivery` : 'Nothing on the way'} tone={openPos.length ? 'alert' : undefined} onClick={() => shop.navigate('purchases', { status: 'Ordered' })} />
      </div>

      <Panel pad={false}>
        <FilterBar search={q} onSearch={setQ} placeholder="Search name, contact, phone">
          <ASelect value={status} onChange={(e) => setStatus(e.target.value)} options={['All statuses', 'Active', 'Inactive']} className="w-full sm:w-40" aria-label="Status" />
        </FilterBar>

        {loading ? <TableSkeleton rows={5} cols={6} /> : list.length === 0 ? (
          <EmptyState icon={Truck} title={q || status !== 'All statuses' ? 'No suppliers match' : 'No suppliers yet'} action={q || status !== 'All statuses' ? <AdminBtn variant="outline" onClick={() => { setQ(''); setStatus('All statuses') }}>Clear filters</AdminBtn> : <AdminBtn onClick={() => open()}><Plus className="h-4 w-4" /> Add Supplier</AdminBtn>}>
            {q || status !== 'All statuses' ? 'Try a different search or filter.' : 'Add the shops and wholesalers you buy stock from.'}
          </EmptyState>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="border-b border-line bg-cream/40"><tr><Th>Supplier</Th><Th>Contact</Th><Th className="text-right">Orders</Th><Th className="text-right">Total purchases</Th><Th>Last order</Th><Th>Status</Th><Th className="text-right">Actions</Th></tr></thead>
                <tbody>
                  {pager.slice.map((s) => {
                    const st = stats(s)
                    return (
                      <tr key={s.id} className="border-b border-line last:border-0 hover:bg-cream/40">
                        <Td className="whitespace-normal">
                          <button onClick={() => open(s)} className="text-left font-bold hover:text-pink">{s.name}</button>
                          <div className="flex items-center gap-1 text-xs text-plum-soft"><MapPin className="h-3 w-3 shrink-0" />{s.address || '—'}</div>
                        </Td>
                        <Td className="whitespace-normal">
                          <div className="font-bold">{s.contact || '—'}</div>
                          <div className="text-xs text-plum-soft">{s.phone}{s.email && <> · <a href={`mailto:${s.email}`} className="hover:text-purple hover:underline">{s.email}</a></>}</div>
                        </Td>
                        <Td className="text-right">
                          <span className="font-bold">{st.orders}</span>
                          {st.open > 0 && <span className="ml-1.5 rounded-full bg-sky/40 px-1.5 text-[11px] font-extrabold text-[#1E5D80]">{st.open} open</span>}
                        </Td>
                        <Td className="text-right font-bold">{rs(st.spend)}</Td>
                        <Td className="text-plum-soft">{st.last ?? '—'}</Td>
                        <Td><StatusBadge status={s.status} /></Td>
                        <Td className="text-right">
                          <div className="inline-flex gap-1">
                            <AdminBtn variant="outline" className="h-8 px-2.5" disabled={s.status === 'Inactive'} title={s.status === 'Inactive' ? 'Activate this supplier to order from them' : undefined} onClick={() => shop.navigate('purchases', { view: 'new', supplier: s.id })}>New purchase</AdminBtn>
                            <button onClick={() => open(s)} className="grid h-8 w-8 place-items-center rounded-md text-plum-soft hover:bg-cream hover:text-plum" aria-label={`Edit ${s.name}`}><Pencil className="h-4 w-4" /></button>
                          </div>
                        </Td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line md:hidden">
              {pager.slice.map((s) => {
                const st = stats(s)
                return (
                  <li key={s.id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <button onClick={() => open(s)} className="text-left font-bold">{s.name}</button>
                      <StatusBadge status={s.status} />
                    </div>
                    <div className="mt-1 text-xs text-plum-soft">{s.contact} · {s.phone}</div>
                    <div className="mt-2 flex items-center justify-between text-sm">
                      <span className="text-plum-soft">{st.orders} orders{st.open ? ` · ${st.open} open` : ''}</span>
                      <b>{rs(st.spend)}</b>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <a href={`tel:${s.phone.replace(/\s/g, '')}`} className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-line text-sm font-bold"><Phone className="h-4 w-4" /> Call</a>
                      <AdminBtn variant="outline" className="h-10 flex-1" disabled={s.status === 'Inactive'} onClick={() => shop.navigate('purchases', { view: 'new', supplier: s.id })}>New purchase</AdminBtn>
                    </div>
                  </li>
                )
              })}
            </ul>
            <Pagination {...pager} />
          </>
        )}
      </Panel>

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? `Edit ${editing?.name ?? 'supplier'}` : 'Add supplier'}
        width="max-w-2xl"
        footer={<><AdminBtn variant="ghost" onClick={() => setDraft(null)}>Cancel</AdminBtn><AdminBtn onClick={save}>{draft?.id ? 'Save changes' : 'Add supplier'}</AdminBtn></>}
      >
        {draft && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Err msg={errors.name} className="sm:col-span-2"><AInput label="Supplier name *" value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Pettah Fancy Wholesale" aria-invalid={!!errors.name} autoFocus /></Err>
              <AInput label="Contact person" value={draft.contact} onChange={(e) => set({ contact: e.target.value })} placeholder="e.g. Mr. Rizwan" />
              <Err msg={errors.phone}><AInput label="Phone number *" type="tel" value={draft.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="011 234 5678 or +86 …" aria-invalid={!!errors.phone} /></Err>
              <Err msg={errors.email} className="sm:col-span-2"><AInput label="Email" type="email" value={draft.email} onChange={(e) => set({ email: e.target.value })} placeholder="orders@supplier.lk" aria-invalid={!!errors.email} /></Err>
              <ATextarea label="Address" rows={2} value={draft.address} onChange={(e) => set({ address: e.target.value })} className="sm:col-span-2" />
              <ATextarea label="Notes" rows={3} value={draft.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Payment terms, minimum order, lead times…" className="sm:col-span-2" />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-cream/70 px-4 py-3 text-sm">
              <span><b>Active supplier</b><span className="block text-xs text-plum-soft">Inactive suppliers can’t be picked for new purchases.</span></span>
              <Toggle on={draft.status === 'Active'} onChange={(v) => set({ status: v ? 'Active' : 'Inactive' })} label="Active supplier" />
            </div>

            {editing && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="font-display font-semibold">Purchase history</h4>
                  <span className="text-sm font-bold">{rs(supplierSpend(editing, shop.purchases))} all time</span>
                </div>
                {history.length === 0 ? <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-plum-soft">No purchase orders recorded yet.</p> : (
                  <ul className="divide-y divide-line rounded-xl border border-line">
                    {history.map((p) => (
                      <li key={p.id}>
                        <button onClick={() => { setDraft(null); shop.navigate('purchases', { id: p.id }) }} className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-cream/50">
                          <span className="font-bold">{p.id}</span>
                          <span className="text-plum-soft">{p.date}</span>
                          <span className="ml-auto font-bold">{rs(purchaseTotal(p))}</span>
                          <StatusBadge status={p.status} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {editing.historic > 0 && <p className="mt-2 text-xs text-plum-soft">Includes {rs(editing.historic)} of purchases from before this log started.</p>}
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-plum-soft">
                  {editing.contact && <span className="inline-flex items-center gap-1"><User className="h-3.5 w-3.5" />{editing.contact}</span>}
                  {editing.email && <a href={`mailto:${editing.email}`} className="inline-flex items-center gap-1 hover:text-purple"><Mail className="h-3.5 w-3.5" />{editing.email}</a>}
                  <a href={`tel:${editing.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1 hover:text-purple"><Phone className="h-3.5 w-3.5" />{editing.phone}</a>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </AdminShell>
  )
}

function Err({ msg, className, children }: { msg?: string; className?: string; children: React.ReactNode }) {
  return <div className={className}>{children}{msg && <p className="mt-1 text-xs font-bold text-danger">{msg}</p>}</div>
}

export const args = {
  state: 'ready',
}

export const argTypes = {
  state: { control: 'radio', options: ['ready', 'loading'] },
}
