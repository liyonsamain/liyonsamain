import React, { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Download, Mail, MapPin, MessageCircle, Pencil, Phone, Plus, ShoppingBag, StickyNote, Trash2, Users } from 'lucide-react'
import { AdminShell, AdminBtn, AInput, ASelect, Modal, Panel, StatusBadge, Th, Td } from '../shared/admin/AdminShell'
import { ATextarea, ConfirmDialog, EmptyState, FilterBar, Pagination, StatCard, TableSkeleton, usePagination } from '../shared/admin/kit'
import { Address, adminOrders, Customer, customerStats, ordersOf, today, whatsappLink } from '../shared/admin/data'
import { rs } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function Customers(props: Props) {
  const { customerId, state } = { ...args, ...props }
  return customerId ? <CustomerDetail id={customerId} /> : <CustomerList loading={state === 'loading'} />
}

const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
const TINTS = ['bg-blush', 'bg-lavender', 'bg-mint', 'bg-butter', 'bg-sky']
function Avatar({ c, size = 'h-9 w-9 text-sm' }: { c: Pick<Customer, 'id' | 'name'>; size?: string }) {
  const tint = TINTS[Number(c.id.replace(/\D/g, '')) % TINTS.length]
  return <span className={`grid shrink-0 place-items-center rounded-full font-extrabold ${tint} ${size}`}>{initials(c.name)}</span>
}

const DISTRICTS = ['Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota', 'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale', 'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya']
const SORTS = ['Most spent', 'Most orders', 'Recent order', 'Newest customer', 'Name A–Z'] as const

/* ------------------------------------------------------------------ */
/* List                                                                */
/* ------------------------------------------------------------------ */

function CustomerList({ loading: initialLoading }: { loading: boolean }) {
  const shop = useShop()
  const [q, setQ] = useState('')
  const [type, setType] = useState('All customers')
  const [sort, setSort] = useState<string>('Most spent')
  const [loading, setLoading] = useState(initialLoading)
  useEffect(() => {
    setLoading(initialLoading)
    if (!initialLoading) return
    const t = setTimeout(() => setLoading(false), 1200)
    return () => clearTimeout(t)
  }, [initialLoading])

  const rows = useMemo(() => shop.customers.map((c) => ({ c, s: customerStats(c, adminOrders), lastOrder: ordersOf(c, adminOrders)[0] })), [shop.customers])
  const list = useMemo(() => {
    const filtered = rows.filter(({ c, s }) =>
      (type === 'All customers' || (type === 'Repeat customers' ? s.orders > 1 : s.orders <= 1)) &&
      (!q || `${c.name} ${c.phone} ${c.phone.replace(/\s/g, '')} ${c.email} ${c.city}`.toLowerCase().includes(q.toLowerCase())),
    )
    const idx = (c: Customer) => shop.customers.indexOf(c)
    return [...filtered].sort((a, b) =>
      sort === 'Most orders' ? b.s.orders - a.s.orders
      : sort === 'Recent order' ? (a.lastOrder ? adminOrders.indexOf(a.lastOrder) : 999) - (b.lastOrder ? adminOrders.indexOf(b.lastOrder) : 999)
      : sort === 'Newest customer' ? +new Date(b.c.joined) - +new Date(a.c.joined)
      : sort === 'Name A–Z' ? a.c.name.localeCompare(b.c.name)
      : b.s.spent - a.s.spent || idx(a.c) - idx(b.c))
  }, [rows, q, type, sort, shop.customers])
  const pager = usePagination(list, 10)

  const revenue = rows.reduce((t, r) => t + r.s.spent, 0)
  const repeat = rows.filter((r) => r.s.orders > 1).length
  const paidOrders = rows.reduce((t, r) => t + r.s.paidOrders, 0)

  const exportCsv = () => {
    const out = [['Name', 'Mobile', 'Email', 'City', 'Orders', 'Total spent (LKR)', 'Last order', 'Customer since'], ...list.map(({ c, s }) => [c.name, c.phone, c.email, c.city, String(s.orders), String(s.spent), s.last, c.joined])]
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([out.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' }))
    a.download = 'liyonsa-customers.csv'
    a.click()
    URL.revokeObjectURL(a.href)
    shop.toast(`Exported ${list.length} customers`)
  }

  return (
    <AdminShell active="customers" title="Customers" subtitle={`${shop.customers.length} customers`} actions={<AdminBtn variant="outline" onClick={exportCsv} disabled={!list.length}><Download className="h-4 w-4" /> Export CSV</AdminBtn>}>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Customers" value={String(shop.customers.length)} note="Accounts and guest checkouts" />
        <StatCard label="Repeat customers" value={`${Math.round((repeat / Math.max(1, rows.length)) * 100)}%`} note={`${repeat} ordered more than once`} onClick={() => setType('Repeat customers')} />
        <StatCard label="Customer spend" value={rs(revenue)} note="Excludes cancelled & returned" />
        <StatCard label="Average order" value={rs(Math.round(revenue / Math.max(1, paidOrders)))} note="Per completed order" />
      </div>

      <Panel pad={false}>
        <FilterBar search={q} onSearch={setQ} placeholder="Search name, mobile, email, city">
          <ASelect value={type} onChange={(e) => setType(e.target.value)} options={['All customers', 'Repeat customers', 'One-time customers']} className="w-full sm:w-48" aria-label="Customer type" />
          <ASelect value={sort} onChange={(e) => setSort(e.target.value)} options={[...SORTS]} className="w-full sm:w-44" aria-label="Sort by" />
        </FilterBar>
        {loading ? <TableSkeleton rows={8} cols={6} /> : list.length === 0 ? (
          <EmptyState icon={Users} title="No customers match" action={<AdminBtn variant="outline" onClick={() => { setQ(''); setType('All customers') }}>Clear filters</AdminBtn>}>Try searching by mobile number without spaces, or a different filter.</EmptyState>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="border-b border-line bg-cream/40"><tr><Th>Customer</Th><Th>Mobile</Th><Th>Email</Th><Th className="text-right">Orders</Th><Th className="text-right">Total spent</Th><Th>Last order</Th></tr></thead>
                <tbody>
                  {pager.slice.map(({ c, s }) => (
                    <tr key={c.id} onClick={() => shop.navigate('customers', { id: c.id })} className="cursor-pointer border-b border-line last:border-0 hover:bg-cream/40">
                      <Td>
                        <div className="flex items-center gap-3">
                          <Avatar c={c} />
                          <div><div className="font-bold">{c.name}</div><div className="text-xs text-plum-soft">{c.city}</div></div>
                        </div>
                      </Td>
                      <Td>{c.phone}</Td>
                      <Td className="text-plum-soft">{c.email || '—'}</Td>
                      <Td className="text-right font-bold">{s.orders}</Td>
                      <Td className="text-right font-bold">{rs(s.spent)}</Td>
                      <Td className="text-plum-soft">{s.last}</Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line md:hidden">
              {pager.slice.map(({ c, s }) => (
                <li key={c.id}>
                  <button onClick={() => shop.navigate('customers', { id: c.id })} className="flex w-full items-center gap-3 p-4 text-left">
                    <Avatar c={c} size="h-11 w-11 text-sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-bold">{c.name}</div>
                      <div className="text-xs text-plum-soft">{c.phone} · {c.city}</div>
                    </div>
                    <div className="text-right"><div className="font-bold">{rs(s.spent)}</div><div className="text-xs text-plum-soft">{s.orders} orders</div></div>
                  </button>
                </li>
              ))}
            </ul>
            <Pagination {...pager} />
          </>
        )}
      </Panel>
    </AdminShell>
  )
}

/* ------------------------------------------------------------------ */
/* Detail                                                              */
/* ------------------------------------------------------------------ */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const blankAddress: Address = { id: '', label: 'Home', line: '', city: '', district: 'Colombo', phone: '', isDefault: false }

function CustomerDetail({ id }: { id: string }) {
  const shop = useShop()
  const c = shop.customers.find((x) => x.id === id)
  const [note, setNote] = useState('')
  const [editing, setEditing] = useState<Pick<Customer, 'name' | 'phone' | 'email' | 'city'> | null>(null)
  const [address, setAddress] = useState<Address | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [removeAddress, setRemoveAddress] = useState<Address | null>(null)

  if (!c) {
    return (
      <AdminShell active="customers" title="Customer not found" actions={<AdminBtn variant="ghost" onClick={() => shop.navigate('customers')}><ArrowLeft className="h-4 w-4" /> Customers</AdminBtn>}>
        <Panel><EmptyState icon={Users} title="We couldn’t find this customer" action={<AdminBtn onClick={() => shop.navigate('customers')}>Back to customers</AdminBtn>}>They may have been removed, or the link is wrong.</EmptyState></Panel>
      </AdminShell>
    )
  }

  const s = customerStats(c, adminOrders)
  const orders = ordersOf(c, adminOrders)
  const save = (patch: Partial<Customer>) => shop.update({ customers: shop.customers.map((x) => (x.id === c.id ? { ...x, ...patch } : x)) })

  const addNote = () => {
    if (!note.trim()) return
    save({ notes: [{ id: `n${Date.now()}`, date: today(), by: 'Amaya', text: note.trim() }, ...c.notes] })
    setNote('')
    shop.toast('Note added')
  }

  const saveContact = () => {
    if (!editing) return
    const e: Record<string, string> = {}
    if (!editing.name.trim()) e.name = 'Enter the customer’s name.'
    if (editing.phone.replace(/\D/g, '').length < 9) e.phone = 'Enter a valid mobile number, e.g. 077 123 4567.'
    else if (shop.customers.some((x) => x.id !== c.id && x.phone.replace(/\D/g, '') === editing.phone.replace(/\D/g, ''))) e.phone = 'Another customer already uses this number.'
    if (editing.email.trim() && !EMAIL.test(editing.email.trim())) e.email = 'Enter a valid email, or leave it empty.'
    setErrors(e)
    if (Object.keys(e).length) return
    save({ ...editing, name: editing.name.trim(), email: editing.email.trim() })
    setEditing(null)
    shop.toast('Contact details saved')
  }

  const saveAddress = () => {
    if (!address) return
    const e: Record<string, string> = {}
    if (!address.line.trim()) e.line = 'Enter the street address.'
    if (!address.city.trim()) e.city = 'Enter the city or town.'
    setErrors(e)
    if (Object.keys(e).length) return
    const isNew = !address.id
    const next = { ...address, id: address.id || `a${Date.now()}`, phone: address.phone || c.phone }
    let list = isNew ? [...c.addresses, next] : c.addresses.map((a) => (a.id === next.id ? next : a))
    if (next.isDefault || list.length === 1) list = list.map((a) => ({ ...a, isDefault: a.id === next.id }))
    save({ addresses: list })
    setAddress(null)
    shop.toast(isNew ? 'Address added' : 'Address saved')
  }

  const makeDefault = (aid: string) => { save({ addresses: c.addresses.map((a) => ({ ...a, isDefault: a.id === aid })) }); shop.toast('Default address updated') }

  return (
    <AdminShell
      active="customers"
      title={c.name}
      subtitle={`Customer since ${c.joined} · ${c.city}`}
      actions={<>
        <AdminBtn variant="ghost" onClick={() => shop.navigate('customers')}><ArrowLeft className="h-4 w-4" /> Customers</AdminBtn>
        <a href={whatsappLink(c.phone)} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 text-sm font-bold hover:border-plum/30"><MessageCircle className="h-4 w-4 text-success" /> WhatsApp</a>
        <a href={`tel:${c.phone.replace(/\s/g, '')}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 text-sm font-bold hover:border-plum/30"><Phone className="h-4 w-4" /> Call</a>
      </>}
    >
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Orders" value={String(s.orders)} note={orders.length < s.orders ? `${s.orders - orders.length} before Jun 2025` : 'All shown below'} />
        <StatCard label="Total spent" value={rs(s.spent)} note="Excludes cancelled & returned" />
        <StatCard label="Average order" value={rs(s.avg)} />
        <StatCard label="Last order" value={s.last} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <div className="min-w-0 space-y-5">
          <Panel title="Order history" pad={false}>
            {orders.length === 0 && !c.prior.orders ? (
              <EmptyState icon={ShoppingBag} title="No orders yet">Orders this customer places will show here.</EmptyState>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-line bg-cream/40"><tr><Th>Order</Th><Th>Date</Th><Th className="text-right">Items</Th><Th className="text-right">Total</Th><Th>Payment</Th><Th>Status</Th></tr></thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id} onClick={() => shop.navigate('order', { id: o.id })} className="cursor-pointer border-b border-line last:border-0 hover:bg-cream/40">
                        <Td className="font-bold text-purple">{o.id}</Td>
                        <Td className="text-plum-soft">{o.date}</Td>
                        <Td className="text-right">{o.items.reduce((t, i) => t + i.qty, 0)}</Td>
                        <Td className="text-right font-bold">{rs(o.total)}</Td>
                        <Td><span className="mr-1.5 text-xs text-plum-soft">{o.method}</span><StatusBadge status={o.pay} /></Td>
                        <Td><StatusBadge status={o.status} /></Td>
                      </tr>
                    ))}
                    {c.prior.orders > 0 && (
                      <tr className="bg-cream/30 text-plum-soft">
                        <Td className="italic">{c.prior.orders} earlier {c.prior.orders === 1 ? 'order' : 'orders'}</Td>
                        <Td>Before Jun 2025</Td><Td /><Td className="text-right font-bold">{rs(c.prior.spent)}</Td><Td /><Td><StatusBadge status="Delivered" /></Td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel title="Customer notes" action={<span className="text-xs text-plum-soft">Only visible to your team</span>}>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <ATextarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) addNote() }} placeholder="e.g. Prefers delivery after 5 pm" className="flex-1" aria-label="New note" />
              <AdminBtn onClick={addNote} disabled={!note.trim()} className="h-10"><Plus className="h-4 w-4" /> Add note</AdminBtn>
            </div>
            {c.notes.length === 0 ? <p className="mt-4 text-sm text-plum-soft">No notes yet.</p> : (
              <ul className="mt-4 space-y-3">
                {c.notes.map((n) => (
                  <li key={n.id} className="group flex gap-3 rounded-xl bg-cream/60 p-3 text-sm">
                    <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-purple" />
                    <div className="min-w-0 flex-1"><p>{n.text}</p><p className="mt-1 text-xs text-plum-soft">{n.by} · {n.date}</p></div>
                    <button onClick={() => { save({ notes: c.notes.filter((x) => x.id !== n.id) }); shop.toast('Note deleted') }} className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-plum-soft transition-opacity hover:bg-white hover:text-danger sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100" aria-label="Delete note"><Trash2 className="h-3.5 w-3.5" /></button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Contact details" action={<button onClick={() => { setErrors({}); setEditing({ name: c.name, phone: c.phone, email: c.email, city: c.city }) }} className="inline-flex items-center gap-1 text-sm font-bold text-purple hover:underline"><Pencil className="h-3.5 w-3.5" /> Edit</button>}>
            <div className="flex items-center gap-3">
              <Avatar c={c} size="h-12 w-12 text-base" />
              <div><b className="block">{c.name}</b><span className="text-xs text-plum-soft">Customer since {c.joined}</span></div>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <a href={`tel:${c.phone.replace(/\s/g, '')}`} className="flex items-center gap-2 hover:text-purple"><Phone className="h-4 w-4 text-plum-soft" />{c.phone}</a>
              {c.email ? <a href={`mailto:${c.email}`} className="flex items-center gap-2 break-all hover:text-purple"><Mail className="h-4 w-4 shrink-0 text-plum-soft" />{c.email}</a> : <span className="flex items-center gap-2 text-plum-soft"><Mail className="h-4 w-4" />No email</span>}
              <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-plum-soft" />{c.city}</span>
            </div>
          </Panel>

          <Panel title="Addresses" action={<button onClick={() => { setErrors({}); setAddress({ ...blankAddress, isDefault: c.addresses.length === 0 }) }} className="inline-flex items-center gap-1 text-sm font-bold text-purple hover:underline"><Plus className="h-3.5 w-3.5" /> Add</button>}>
            {c.addresses.length === 0 ? <p className="text-sm text-plum-soft">No saved addresses.</p> : (
              <ul className="space-y-3">
                {c.addresses.map((a) => (
                  <li key={a.id} className={`rounded-xl border p-3 text-sm ${a.isDefault ? 'border-pink/40 bg-blush-soft/40' : 'border-line'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <b>{a.label}</b>
                      {a.isDefault ? <span className="rounded-full bg-pink px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">Default</span> : <button onClick={() => makeDefault(a.id)} className="text-xs font-bold text-purple hover:underline">Make default</button>}
                    </div>
                    <p className="mt-1 text-plum-soft">{a.line}, {a.city}, {a.district} District</p>
                    <p className="text-xs text-plum-soft">{a.phone}</p>
                    <div className="mt-2 flex gap-3 text-xs font-bold">
                      <button onClick={() => { setErrors({}); setAddress({ ...a }) }} className="text-purple hover:underline">Edit</button>
                      <button onClick={() => setRemoveAddress(a)} className="text-plum-soft hover:text-danger">Remove</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit contact details" footer={<><AdminBtn variant="ghost" onClick={() => setEditing(null)}>Cancel</AdminBtn><AdminBtn onClick={saveContact}>Save</AdminBtn></>}>
        {editing && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field err={errors.name} className="sm:col-span-2"><AInput label="Full name *" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} aria-invalid={!!errors.name} /></Field>
            <Field err={errors.phone}><AInput label="Mobile number *" type="tel" value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} aria-invalid={!!errors.phone} /></Field>
            <AInput label="City" value={editing.city} onChange={(e) => setEditing({ ...editing, city: e.target.value })} />
            <Field err={errors.email} className="sm:col-span-2"><AInput label="Email" type="email" value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} aria-invalid={!!errors.email} /></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!address} onClose={() => setAddress(null)} title={address?.id ? 'Edit address' : 'Add address'} footer={<><AdminBtn variant="ghost" onClick={() => setAddress(null)}>Cancel</AdminBtn><AdminBtn onClick={saveAddress}>Save address</AdminBtn></>}>
        {address && (
          <div className="grid gap-4 sm:grid-cols-2">
            <AInput label="Label" value={address.label} onChange={(e) => setAddress({ ...address, label: e.target.value })} placeholder="Home, Office, Hostel" />
            <AInput label="Phone for delivery" type="tel" value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} placeholder={c.phone} />
            <Field err={errors.line} className="sm:col-span-2"><AInput label="Street address *" value={address.line} onChange={(e) => setAddress({ ...address, line: e.target.value })} aria-invalid={!!errors.line} /></Field>
            <Field err={errors.city}><AInput label="City / town *" value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} aria-invalid={!!errors.city} /></Field>
            <ASelect label="District" value={address.district} onChange={(e) => setAddress({ ...address, district: e.target.value })} options={DISTRICTS} />
            <label className="flex items-center gap-2 text-sm font-bold sm:col-span-2"><input type="checkbox" checked={address.isDefault} onChange={(e) => setAddress({ ...address, isDefault: e.target.checked })} className="h-4 w-4 accent-pink" /> Use as default delivery address</label>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!removeAddress} onClose={() => setRemoveAddress(null)} title="Remove this address?" confirmLabel="Remove" onConfirm={() => {
        if (!removeAddress) return
        let list = c.addresses.filter((a) => a.id !== removeAddress.id)
        if (removeAddress.isDefault && list.length) list = list.map((a, i) => ({ ...a, isDefault: i === 0 }))
        save({ addresses: list })
        shop.toast('Address removed')
      }}>
        <b className="text-plum">{removeAddress?.label}</b>: {removeAddress?.line}. Past orders keep the address they were sent to.
      </ConfirmDialog>
    </AdminShell>
  )
}

function Field({ err, className, children }: { err?: string; className?: string; children: React.ReactNode }) {
  return <div className={className}>{children}{err && <p className="mt-1 text-xs font-bold text-danger">{err}</p>}</div>
}

export const args = {
  customerId: '',
  state: 'ready',
}

export const argTypes = {
  customerId: { control: 'select', options: ['', 'c1', 'c3', 'c7', 'c11'] },
  state: { control: 'radio', options: ['ready', 'loading'] },
}
