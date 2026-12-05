import React, { useMemo, useState } from 'react'
import { Download, Eye, Printer, Search, PackageOpen } from 'lucide-react'
import { AdminShell, AdminBtn, ASelect, Panel, StatusBadge, Th, Td } from '../shared/admin/AdminShell'
import { adminOrders, ORDER_STATUSES, OrderStatus } from '../shared/admin/data'
import { rs } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function Orders(props: Props) {
  const { status: initialStatus, state } = { ...args, ...props }
  const shop = useShop()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState(initialStatus)
  const [method, setMethod] = useState('All methods')
  const [date, setDate] = useState('Last 30 days')
  const [rows, setRows] = useState(adminOrders)

  const list = useMemo(() => rows.filter((o) =>
    (status === 'All' || o.status === status) &&
    (method === 'All methods' || o.method === method) &&
    (!q || `${o.id} ${o.customer} ${o.phone}`.toLowerCase().includes(q.toLowerCase())),
  ), [rows, status, method, q])

  const update = (id: string, s: OrderStatus) => {
    setRows(rows.map((o) => (o.id === id ? { ...o, status: s } : o)))
    shop.toast(`${id} marked as ${s}`)
  }

  const tabs = ['All', ...ORDER_STATUSES]
  return (
    <AdminShell active="orders" title="Orders" subtitle={`${rows.length} orders · ${rows.filter((o) => o.status === 'Pending').length} pending`} actions={<AdminBtn variant="outline"><Download className="h-4 w-4" /> Export CSV</AdminBtn>}>
      <div className="-mx-4 mb-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {tabs.map((t) => {
          const n = t === 'All' ? rows.length : rows.filter((o) => o.status === t).length
          return (
            <button key={t} onClick={() => setStatus(t)} className={`flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-bold transition-colors duration-150 ${status === t ? 'bg-plum text-white' : 'text-plum-soft hover:bg-white'}`}>
              {t} <span className={`text-xs ${status === t ? 'text-white/70' : 'text-plum-soft/70'}`}>{n}</span>
            </button>
          )
        })}
      </div>

      <Panel pad={false}>
        <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
          <label className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-soft" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order no., customer or phone" className="h-10 w-full rounded-lg border border-line pl-9 pr-3 text-sm outline-none focus:border-pink" />
          </label>
          <ASelect value={date} onChange={(e) => setDate(e.target.value)} options={['Today', 'Last 7 days', 'Last 30 days', 'This month', 'Custom range…']} className="w-40" />
          <ASelect value={method} onChange={(e) => setMethod(e.target.value)} options={['All methods', 'COD', 'Online']} className="w-36" />
        </div>

        {state === 'loading' ? (
          <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-11 animate-pulse rounded-lg bg-cream" />)}</div>
        ) : list.length === 0 || state === 'empty' ? (
          <div className="px-6 py-16 text-center">
            <PackageOpen className="mx-auto h-10 w-10 text-lavender" />
            <p className="mt-3 font-display text-lg font-semibold">No orders match these filters</p>
            <AdminBtn variant="outline" className="mt-4" onClick={() => { setQ(''); setStatus('All'); setMethod('All methods') }}>Clear filters</AdminBtn>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-cream/40"><tr><Th>Order No.</Th><Th>Customer</Th><Th>Date</Th><Th>Items</Th><Th>Total</Th><Th>Method</Th><Th>Payment</Th><Th>Order Status</Th><Th className="text-right">Actions</Th></tr></thead>
              <tbody>
                {list.map((o) => (
                  <tr key={o.id} className="border-b border-line last:border-0 hover:bg-cream/40">
                    <Td><button onClick={() => shop.navigate('order', { id: o.id })} className="font-bold text-plum hover:text-pink">{o.id}</button></Td>
                    <Td><span className="font-semibold">{o.customer}</span><span className="block text-xs text-plum-soft">{o.city}</span></Td>
                    <Td className="text-plum-soft">{o.date}</Td>
                    <Td>{o.items.reduce((s, i) => s + i.qty, 0)}</Td>
                    <Td className="font-bold">{rs(o.total)}</Td>
                    <Td>{o.method === 'COD' ? 'Cash on Delivery' : 'Online'}</Td>
                    <Td><StatusBadge status={o.pay} /></Td>
                    <Td>
                      <select value={o.status} onChange={(e) => update(o.id, e.target.value as OrderStatus)} aria-label={`Status for ${o.id}`} className="h-8 rounded-md border border-line bg-white px-2 text-xs font-bold outline-none focus:border-pink">
                        {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </Td>
                    <Td className="text-right">
                      <div className="inline-flex gap-1">
                        <button onClick={() => shop.navigate('order', { id: o.id })} className="grid h-8 w-8 place-items-center rounded-md text-plum-soft hover:bg-cream hover:text-plum" aria-label="View order"><Eye className="h-4 w-4" /></button>
                        <button onClick={() => shop.toast(`Invoice for ${o.id} sent to printer`)} className="grid h-8 w-8 place-items-center rounded-md text-plum-soft hover:bg-cream hover:text-plum" aria-label="Print invoice"><Printer className="h-4 w-4" /></button>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm text-plum-soft">
          <span>Showing {list.length} of {rows.length}</span>
          <div className="flex gap-1"><AdminBtn variant="outline" disabled>Previous</AdminBtn><AdminBtn variant="outline">Next</AdminBtn></div>
        </div>
      </Panel>
    </AdminShell>
  )
}

export const args = {
  status: 'All',
  state: 'default',
}

export const argTypes = {
  status: { control: 'select', options: ['All', 'Pending', 'Confirmed', 'Processing', 'Packed', 'Dispatched', 'Delivered', 'Cancelled', 'Returned'] },
  state: { control: 'radio', options: ['default', 'loading', 'empty'] },
}
