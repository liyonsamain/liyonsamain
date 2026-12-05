import React, { useState } from 'react'
import { ArrowLeft, Banknote, Check, MapPin, Phone, Printer, RotateCcw } from 'lucide-react'
import { AdminShell, AdminBtn, AInput, ASelect, Modal, Panel, StatusBadge } from '../shared/admin/AdminShell'
import { adminOrders, ORDER_STATUSES, OrderStatus, ordersOf } from '../shared/admin/data'
import { findProduct, rs } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function OrderDetails(props: Props) {
  const { orderId } = { ...args, ...props }
  const shop = useShop()
  const order = adminOrders.find((o) => o.id === orderId) ?? adminOrders[3]
  const [status, setStatus] = useState<OrderStatus>(order.status)
  const [pay, setPay] = useState(order.pay)
  const [notes, setNotes] = useState([{ by: 'Amaya', at: '13 Jun, 11:20 AM', text: 'Customer asked for gift wrapping — added a ribbon.' }])
  const [note, setNote] = useState('')
  const [modal, setModal] = useState<null | 'payment' | 'refund'>(null)
  const sub = order.items.reduce((s, i) => s + findProduct(i.productId).price * i.qty, 0)
  const flow = ORDER_STATUSES.slice(0, 6)
  const idx = flow.indexOf(status)

  return (
    <AdminShell
      active="orders"
      title={`Order ${order.id}`}
      subtitle={`Placed ${order.date} · ${order.method === 'COD' ? 'Cash on Delivery' : 'Online payment'}`}
      actions={<>
        <AdminBtn variant="ghost" onClick={() => shop.navigate('orders')}><ArrowLeft className="h-4 w-4" /> Orders</AdminBtn>
        <AdminBtn variant="outline" onClick={() => shop.toast('Invoice ready to print')}><Printer className="h-4 w-4" /> Print Invoice</AdminBtn>
        <AdminBtn variant="outline" onClick={() => setModal('refund')}><RotateCcw className="h-4 w-4" /> Refund / Return</AdminBtn>
      </>}
    >
      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Panel>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2"><StatusBadge status={status} /><StatusBadge status={pay} /></div>
              <div className="flex items-center gap-2">
                <ASelect value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)} options={ORDER_STATUSES} className="w-40" aria-label="Order status" />
                <AdminBtn onClick={() => shop.toast(`Status updated to ${status}`)}>Update</AdminBtn>
              </div>
            </div>
            <ol className="mt-6 grid grid-cols-6 gap-1">
              {flow.map((s, i) => (
                <li key={s} className="text-center">
                  <div className={`h-1.5 rounded-full ${i <= idx ? 'bg-pink' : 'bg-cream'}`} />
                  <p className={`mt-2 truncate text-[11px] font-bold ${i <= idx ? 'text-plum' : 'text-plum-soft'}`}>{s}</p>
                </li>
              ))}
            </ol>
          </Panel>

          <Panel title={`Items (${order.items.length})`} pad={false}>
            <ul className="divide-y divide-line">
              {order.items.map((i) => {
                const p = findProduct(i.productId)
                return (
                  <li key={i.productId} className="flex items-center gap-3 px-5 py-3">
                    <img src={p.image} alt="" className="h-12 w-12 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{p.name}</p><p className="text-xs text-plum-soft">{rs(p.price)} × {i.qty}</p></div>
                    <span className="text-sm font-bold">{rs(p.price * i.qty)}</span>
                  </li>
                )
              })}
            </ul>
            <dl className="space-y-1.5 border-t border-line px-5 py-4 text-sm">
              <div className="flex justify-between"><dt className="text-plum-soft">Subtotal</dt><dd className="font-bold">{rs(sub)}</dd></div>
              <div className="flex justify-between"><dt className="text-plum-soft">Delivery</dt><dd className="font-bold">{rs(order.total - sub)}</dd></div>
              <div className="flex justify-between"><dt className="text-plum-soft">Discount</dt><dd className="font-bold">{rs(0)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 text-base"><dt className="font-bold">Total</dt><dd className="font-extrabold text-pink">{rs(order.total)}</dd></div>
            </dl>
          </Panel>

          <Panel title="Internal notes">
            <ul className="space-y-3">
              {notes.map((n, i) => (
                <li key={i} className="rounded-xl bg-cream/60 p-3 text-sm"><p>{n.text}</p><p className="mt-1 text-xs text-plum-soft">{n.by} · {n.at}</p></li>
              ))}
            </ul>
            <form onSubmit={(e) => { e.preventDefault(); if (note.trim()) { setNotes([...notes, { by: 'Amaya', at: 'Just now', text: note }]); setNote('') } }} className="mt-3 flex gap-2">
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note only staff can see…" className="h-10 min-w-0 flex-1 rounded-lg border border-line px-3 text-sm outline-none focus:border-pink" />
              <AdminBtn variant="secondary" type="submit">Add note</AdminBtn>
            </form>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Customer">
            <button onClick={() => { const c = shop.customers.find((x) => ordersOf(x, [order]).length); shop.navigate('customers', c ? { id: c.id } : undefined) }} className="font-bold hover:text-pink">{order.customer}</button>
            <p className="mt-2 flex items-center gap-2 text-sm text-plum-soft"><Phone className="h-4 w-4" /> {order.phone}</p>
            <p className="mt-1.5 flex items-start gap-2 text-sm text-plum-soft"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /> 24/3, Temple Road, {order.city}</p>
          </Panel>
          <Panel title="Payment">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-plum-soft">Method</dt><dd className="font-bold">{order.method === 'COD' ? 'Cash on Delivery' : 'Online'}</dd></div>
              <div className="flex justify-between"><dt className="text-plum-soft">Status</dt><dd><StatusBadge status={pay} /></dd></div>
              <div className="flex justify-between"><dt className="text-plum-soft">Amount due</dt><dd className="font-bold">{pay === 'Paid' ? rs(0) : rs(order.total)}</dd></div>
            </dl>
            {pay !== 'Paid' && <AdminBtn className="mt-4 w-full" onClick={() => setModal('payment')}><Banknote className="h-4 w-4" /> Record Payment</AdminBtn>}
          </Panel>
          <Panel title="Delivery">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-plum-soft">Courier</dt><dd className="font-bold">Courier partner</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-plum-soft">Tracking no.</dt><dd><input defaultValue={idx >= 4 ? 'CR-2209-48813' : ''} placeholder="Add tracking no." className="h-8 w-36 rounded-md border border-line px-2 text-right text-sm outline-none focus:border-pink" /></dd></div>
            </dl>
          </Panel>
        </div>
      </div>

      <Modal open={modal === 'payment'} onClose={() => setModal(null)} title="Record payment" footer={<><AdminBtn variant="ghost" onClick={() => setModal(null)}>Cancel</AdminBtn><AdminBtn onClick={() => { setPay('Paid'); setModal(null); shop.toast('Payment recorded') }}><Check className="h-4 w-4" /> Record</AdminBtn></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <AInput label="Amount (Rs.)" defaultValue={order.total} />
          <ASelect label="Method" options={['Cash (courier)', 'Bank transfer', 'Online gateway']} />
          <AInput label="Reference" placeholder="Optional" className="sm:col-span-2" />
        </div>
      </Modal>

      <Modal open={modal === 'refund'} onClose={() => setModal(null)} title="Refund or return" footer={<><AdminBtn variant="ghost" onClick={() => setModal(null)}>Cancel</AdminBtn><AdminBtn variant="danger" onClick={() => { setStatus('Returned'); setPay('Refunded'); setModal(null); shop.toast('Return recorded and stock updated') }}>Confirm Refund</AdminBtn></>}>
        <p className="text-sm text-plum-soft">Choose the items being returned. Returned stock is added back to inventory.</p>
        <ul className="mt-4 space-y-2">
          {order.items.map((i) => <li key={i.productId} className="flex items-center gap-3 rounded-lg border border-line p-2.5 text-sm"><input type="checkbox" defaultChecked className="accent-pink" /> <span className="flex-1 font-bold">{findProduct(i.productId).name}</span><span>× {i.qty}</span></li>)}
        </ul>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <AInput label="Refund amount (Rs.)" defaultValue={order.total} />
          <ASelect label="Reason" options={['Damaged on arrival', 'Wrong item', 'Changed mind', 'Other']} />
        </div>
      </Modal>
    </AdminShell>
  )
}

export const args = {
  orderId: 'LY-10433',
}

export const argTypes = {
  orderId: { control: 'select', options: ['LY-10436', 'LY-10434', 'LY-10433', 'LY-10431', 'LY-10430', 'LY-10425'] },
}
