import React, { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowLeft, ArrowRight, Check, CircleSlash, Mail, PackageCheck, Phone, Plus, Printer, ReceiptText, Trash2, Truck } from 'lucide-react'
import { AdminShell, AdminBtn, AInput, ASelect, Panel, StatusBadge, Th, Td } from '../shared/admin/AdminShell'
import { ATextarea, ConfirmDialog, EmptyState, FilterBar, Pagination, StatCard, Tabs, TableSkeleton, usePagination } from '../shared/admin/kit'
import { costOf, landedCost, LOW_STOCK_THRESHOLD, Purchase, PurchaseLine, purchaseSubtotal, purchaseTotal, purchaseUnits, skuOf, Supplier } from '../shared/admin/data'
import { findProduct, products, rs } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function Purchases(props: Props) {
  const { view, purchaseId, supplierId, status, state } = { ...args, ...props }
  if (view === 'new') return <NewPurchase supplierId={supplierId} />
  if (view === 'detail') return <PurchaseDetail id={purchaseId} />
  return <PurchaseList initialStatus={status} loading={state === 'loading'} />
}

const supplierName = (list: Supplier[], id: string) => list.find((s) => s.id === id)?.name ?? 'Unknown supplier'

/* ------------------------------------------------------------------ */
/* List                                                                */
/* ------------------------------------------------------------------ */

type StatusTab = 'All' | Purchase['status']

function PurchaseList({ initialStatus, loading: initialLoading }: { initialStatus: string; loading: boolean }) {
  const shop = useShop()
  const [tab, setTab] = useState<StatusTab>(initialStatus as StatusTab)
  const [q, setQ] = useState('')
  const [supplier, setSupplier] = useState('All suppliers')
  const [loading, setLoading] = useState(initialLoading)
  useEffect(() => setTab(initialStatus as StatusTab), [initialStatus])
  useEffect(() => {
    setLoading(initialLoading)
    if (!initialLoading) return
    const t = setTimeout(() => setLoading(false), 1200)
    return () => clearTimeout(t)
  }, [initialLoading])

  const list = useMemo(() => shop.purchases.filter((p) =>
    (tab === 'All' || p.status === tab) &&
    (supplier === 'All suppliers' || supplierName(shop.suppliers, p.supplier) === supplier) &&
    (!q || `${p.id} ${p.ref ?? ''} ${supplierName(shop.suppliers, p.supplier)} ${p.items.map((l) => findProduct(l.product).name).join(' ')}`.toLowerCase().includes(q.toLowerCase())),
  ), [shop.purchases, shop.suppliers, tab, supplier, q])
  const pager = usePagination(list, 10)

  const open = shop.purchases.filter((p) => p.status === 'Ordered')
  const received = shop.purchases.filter((p) => p.status === 'Received')
  const count = (s: StatusTab) => (s === 'All' ? shop.purchases.length : shop.purchases.filter((p) => p.status === s).length)
  const filtering = !!q || supplier !== 'All suppliers'

  return (
    <AdminShell
      active="purchases"
      title="Purchases"
      subtitle="Stock bought from suppliers"
      actions={<>
        <AdminBtn variant="outline" onClick={() => shop.navigate('suppliers')}><Truck className="h-4 w-4" /> Suppliers</AdminBtn>
        <AdminBtn onClick={() => shop.navigate('purchases', { view: 'new' })}><Plus className="h-4 w-4" /> New Purchase</AdminBtn>
      </>}
    >
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Received purchases" value={rs(received.reduce((t, p) => t + purchaseTotal(p), 0))} note={`${received.length} orders, incl. shipping`} />
        <StatCard label="Open orders" value={String(open.length)} note={open.length ? `${rs(open.reduce((t, p) => t + purchaseTotal(p), 0))} on the way` : 'Nothing on the way'} tone={open.length ? 'alert' : undefined} onClick={() => setTab('Ordered')} />
        <StatCard label="Units on order" value={open.reduce((t, p) => t + purchaseUnits(p), 0).toLocaleString('en-LK')} note="Added to stock when received" />
        <StatCard label="Products to restock" value={String(products.filter((p) => (shop.stock[p.id] ?? 0) <= LOW_STOCK_THRESHOLD).length)} note={`At or below ${LOW_STOCK_THRESHOLD} units`} tone="danger" onClick={() => shop.navigate('inventory', { tab: 'stock' })} />
      </div>

      <Tabs<StatusTab> value={tab} onChange={setTab} tabs={(['All', 'Ordered', 'Received', 'Cancelled'] as StatusTab[]).map((s) => ({ id: s, label: s === 'Ordered' ? 'Open orders' : s, count: count(s) }))} />

      <Panel pad={false}>
        <FilterBar search={q} onSearch={setQ} placeholder="Search PO, invoice no., product">
          <ASelect value={supplier} onChange={(e) => setSupplier(e.target.value)} options={['All suppliers', ...shop.suppliers.map((s) => s.name)]} className="w-full sm:w-56" aria-label="Supplier" />
        </FilterBar>
        {loading ? <TableSkeleton rows={6} cols={6} /> : list.length === 0 ? (
          <EmptyState icon={ReceiptText} title={filtering || tab !== 'All' ? 'No purchases match' : 'No purchases yet'} action={filtering || tab !== 'All' ? <AdminBtn variant="outline" onClick={() => { setQ(''); setSupplier('All suppliers'); setTab('All') }}>Clear filters</AdminBtn> : <AdminBtn onClick={() => shop.navigate('purchases', { view: 'new' })}><Plus className="h-4 w-4" /> New Purchase</AdminBtn>}>
            {filtering || tab !== 'All' ? 'Try a different search or filter.' : 'Record stock you buy so costs and inventory stay accurate.'}
          </EmptyState>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-line bg-cream/40"><tr><Th>Purchase</Th><Th>Supplier</Th><Th>Date</Th><Th>Items</Th><Th className="text-right">Total</Th><Th>Status</Th><Th className="text-right"><span className="sr-only">Actions</span></Th></tr></thead>
                <tbody>
                  {pager.slice.map((p) => (
                    <tr key={p.id} onClick={() => shop.navigate('purchases', { id: p.id })} className="cursor-pointer border-b border-line last:border-0 hover:bg-cream/40">
                      <Td><div className="font-bold">{p.id}</div>{p.ref && <div className="text-xs text-plum-soft">Inv. {p.ref}</div>}</Td>
                      <Td>{supplierName(shop.suppliers, p.supplier)}</Td>
                      <Td className="text-plum-soft">{p.date}</Td>
                      <Td>
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-2">
                            {p.items.slice(0, 3).map((l) => <img key={l.product} src={findProduct(l.product).image} alt="" className="h-7 w-7 rounded-full border-2 border-white object-cover" />)}
                          </div>
                          <span className="text-plum-soft">{purchaseUnits(p)} units · {p.items.length} SKUs</span>
                        </div>
                      </Td>
                      <Td className="text-right font-bold">{rs(purchaseTotal(p))}</Td>
                      <Td><StatusBadge status={p.status} /></Td>
                      <Td className="text-right">
                        {p.status === 'Ordered'
                          ? <AdminBtn variant="outline" className="h-8 px-2.5" onClick={(e) => { e.stopPropagation(); shop.navigate('purchases', { id: p.id }) }}>Receive</AdminBtn>
                          : <span className="text-sm font-bold text-purple">View</span>}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination {...pager} />
          </>
        )}
      </Panel>
    </AdminShell>
  )
}

/* ------------------------------------------------------------------ */
/* New purchase                                                        */
/* ------------------------------------------------------------------ */

const STEPS = ['Supplier', 'Products & costs', 'Extra costs & record'] as const
const isoToday = () => new Date().toISOString().slice(0, 10)
const fmtDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
const num = (s: string) => (s === '' ? 0 : Number(s))

function NewPurchase({ supplierId }: { supplierId: string }) {
  const shop = useShop()
  const activeSuppliers = shop.suppliers.filter((s) => s.status === 'Active')
  const [step, setStep] = useState(supplierId ? 1 : 0)
  const [supplier, setSupplier] = useState(activeSuppliers.some((s) => s.id === supplierId) ? supplierId : '')
  const [date, setDate] = useState(isoToday())
  const [ref, setRef] = useState('')
  const [lines, setLines] = useState<{ product: string; qty: string; cost: string }[]>([])
  const [shipping, setShipping] = useState('')
  const [other, setOther] = useState('')
  const [notes, setNotes] = useState('')
  const [receive, setReceive] = useState(true)
  const [error, setError] = useState('')
  const [leaving, setLeaving] = useState(false)
  useEffect(() => setError(''), [step])

  /** Most recent cost paid for a product, falling back to the catalog cost price. */
  const lastCost = (id: string) => shop.purchases.find((p) => p.status !== 'Cancelled' && p.items.some((l) => l.product === id))?.items.find((l) => l.product === id)?.cost ?? costOf(id)

  const add = (id: string) => {
    if (!id) return
    if (lines.some((l) => l.product === id)) {
      setLines(lines.map((l) => (l.product === id ? { ...l, qty: String(num(l.qty) + 1) } : l)))
    } else {
      const suggested = Math.max(10, LOW_STOCK_THRESHOLD * 2 - (shop.stock[id] ?? 0))
      setLines([...lines, { product: id, qty: String(suggested), cost: String(lastCost(id)) }])
    }
  }
  const update = (id: string, patch: Partial<{ qty: string; cost: string }>) => setLines(lines.map((l) => (l.product === id ? { ...l, ...patch } : l)))

  const parsed: Pick<Purchase, 'items' | 'shipping' | 'other'> = {
    items: lines.map((l) => ({ product: l.product, qty: num(l.qty), cost: num(l.cost) })),
    shipping: num(shipping),
    other: num(other),
  }
  const sup = shop.suppliers.find((s) => s.id === supplier)
  const lowStock = products.filter((p) => (shop.stock[p.id] ?? 0) <= LOW_STOCK_THRESHOLD && !lines.some((l) => l.product === p.id))
  const dirty = !!supplier || lines.length > 0

  const validate = (s: number) => {
    if (s === 0) {
      if (!supplier) return 'Choose the supplier you’re buying from.'
      if (!date) return 'Enter the purchase date.'
      if (date > isoToday()) return 'The purchase date can’t be in the future.'
    }
    if (s === 1) {
      if (!lines.length) return 'Add at least one product.'
      const bad = parsed.items.find((l) => !Number.isInteger(l.qty) || l.qty < 1)
      if (bad) return `Enter a whole-number quantity of 1 or more for ${findProduct(bad.product).name}.`
      const noCost = parsed.items.find((l) => !(l.cost > 0))
      if (noCost) return `Enter the unit cost for ${findProduct(noCost.product).name}.`
    }
    if (s === 2) {
      if (parsed.shipping < 0 || parsed.other < 0 || Number.isNaN(parsed.shipping) || Number.isNaN(parsed.other)) return 'Extra costs must be 0 or more.'
    }
    return ''
  }
  const next = () => {
    const e = validate(step)
    if (e) return setError(e)
    setStep(step + 1)
  }
  const record = () => {
    for (const s of [0, 1, 2]) {
      const e = validate(s)
      if (e) { setStep(s); setTimeout(() => setError(e)); return }
    }
    const id = shop.recordPurchase({ supplier, date: fmtDate(date), ref: ref.trim() || undefined, notes: notes.trim() || undefined, ...parsed }, receive)
    shop.toast(receive ? `${id} recorded · ${purchaseUnits(parsed)} units added to stock` : `${id} recorded as an open order`)
    shop.navigate('purchases', { id })
  }

  return (
    <AdminShell
      active="purchases"
      title="New Purchase"
      subtitle="Record stock bought from a supplier"
      actions={<AdminBtn variant="ghost" onClick={() => (dirty ? setLeaving(true) : shop.navigate('purchases'))}><ArrowLeft className="h-4 w-4" /> Purchases</AdminBtn>}
    >
      <ol className="mb-5 flex gap-2" aria-label="Steps">
        {STEPS.map((label, i) => (
          <li key={label} className="min-w-0 flex-1">
            <button disabled={i > step} onClick={() => setStep(i)} aria-current={i === step ? 'step' : undefined} className="w-full text-left disabled:cursor-default">
              <span className={`block h-1.5 rounded-full transition-colors duration-200 ${i <= step ? 'bg-pink' : 'bg-plum/10'}`} />
              <span className={`mt-2 flex items-center gap-1.5 text-xs font-bold sm:text-sm ${i === step ? 'text-plum' : 'text-plum-soft'}`}>
                <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] ${i < step ? 'bg-pink text-white' : i === step ? 'bg-plum text-white' : 'bg-plum/10'}`}>{i < step ? <Check className="h-3 w-3" /> : i + 1}</span>
                <span className="truncate">{label}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-5">
          {step === 0 && (
            <Panel title="1. Choose a supplier" action={<button onClick={() => shop.navigate('suppliers')} className="text-sm font-bold text-purple hover:underline">Manage suppliers</button>}>
              <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Supplier">
                {activeSuppliers.map((s) => (
                  <label key={s.id} className={`flex cursor-pointer flex-col rounded-xl border p-4 transition-colors duration-150 ${supplier === s.id ? 'border-pink bg-blush-soft/60' : 'border-line hover:border-plum/20'}`}>
                    <input type="radio" name="supplier" className="sr-only" checked={supplier === s.id} onChange={() => setSupplier(s.id)} />
                    <span className="flex items-start justify-between gap-2"><b>{s.name}</b>{supplier === s.id && <Check className="h-4 w-4 shrink-0 text-pink" />}</span>
                    <span className="mt-0.5 text-xs text-plum-soft">{[s.contact, s.phone].filter(Boolean).join(' · ')}</span>
                    {s.notes && <span className="mt-2 line-clamp-2 text-xs text-plum">{s.notes}</span>}
                  </label>
                ))}
              </div>
              <div className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
                <AInput label="Purchase date *" type="date" value={date} max={isoToday()} onChange={(e) => setDate(e.target.value)} />
                <AInput label="Supplier invoice / reference" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Optional, e.g. INV-2291" />
              </div>
            </Panel>
          )}

          {step === 1 && (
            <Panel title="2. Add products, quantities and costs">
              <div className="flex flex-wrap gap-2">
                <ASelect value="Add a product…" onChange={(e) => add(products.find((p) => `${p.name} · ${skuOf(p.id)}` === e.target.value)?.id ?? '')} options={['Add a product…', ...products.map((p) => `${p.name} · ${skuOf(p.id)}`)]} className="min-w-0 flex-1" aria-label="Add a product" />
              </div>
              {lowStock.length > 0 && (
                <div className="mt-3">
                  <div className="mb-1.5 flex items-center gap-1 text-xs font-bold text-warning"><AlertTriangle className="h-3.5 w-3.5" /> Running low: tap to add</div>
                  <div className="flex flex-wrap gap-1.5">
                    {lowStock.slice(0, 8).map((p) => (
                      <button key={p.id} onClick={() => add(p.id)} className="inline-flex items-center gap-1 rounded-full border border-butter bg-[#FFFBE6] px-2.5 py-1 text-xs font-bold hover:border-warning">
                        <Plus className="h-3 w-3" />{p.name} <span className="text-warning">({shop.stock[p.id] ?? 0})</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {lines.length === 0 ? (
                <p className="mt-5 rounded-xl border border-dashed border-line p-8 text-center text-sm text-plum-soft">No products yet. Pick one above to start.</p>
              ) : (
                <div className="mt-5 space-y-3">
                  <div className="hidden grid-cols-[1fr_90px_110px_110px_32px] gap-3 px-1 text-xs font-bold text-plum-soft md:grid"><span>Product</span><span>Qty</span><span>Unit cost (Rs.)</span><span className="text-right">Line total</span><span /></div>
                  {lines.map((l) => {
                    const p = findProduct(l.product)
                    const total = num(l.qty) * num(l.cost)
                    return (
                      <div key={l.product} className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-xl border border-line p-3 md:grid-cols-[1fr_90px_110px_110px_32px] md:border-0 md:p-0">
                        <div className="col-span-2 flex min-w-0 items-center gap-2.5 md:col-span-1">
                          <img src={p.image} alt="" className="h-10 w-10 rounded-lg object-cover" />
                          <div className="min-w-0">
                            <div className="truncate text-sm font-bold">{p.name}</div>
                            <div className="text-xs text-plum-soft">{skuOf(p.id)} · {shop.stock[p.id] ?? 0} in stock · sells {rs(p.price)}</div>
                          </div>
                        </div>
                        <label className="flex items-center gap-2 md:block"><span className="w-16 text-xs font-bold text-plum-soft md:hidden">Qty</span><input inputMode="numeric" value={l.qty} onChange={(e) => update(l.product, { qty: e.target.value.replace(/[^\d]/g, '') })} aria-label={`Quantity of ${p.name}`} className="h-10 w-full rounded-lg border border-line px-3 text-sm outline-none focus:border-pink" /></label>
                        <label className="flex items-center gap-2 md:block"><span className="w-16 text-xs font-bold text-plum-soft md:hidden">Unit cost</span><input inputMode="decimal" value={l.cost} onChange={(e) => update(l.product, { cost: e.target.value.replace(/[^\d.]/g, '') })} aria-label={`Unit cost of ${p.name}`} className="h-10 w-full rounded-lg border border-line px-3 text-sm outline-none focus:border-pink" /></label>
                        <div className="text-right text-sm font-bold">{rs(total)}{num(l.cost) >= p.price && <div className="text-xs font-bold text-danger">Costs more than it sells for</div>}</div>
                        <button onClick={() => setLines(lines.filter((x) => x.product !== l.product))} className="grid h-8 w-8 place-items-center justify-self-end rounded-md text-plum-soft hover:bg-[#FFF2F4] hover:text-danger" aria-label={`Remove ${p.name}`}><Trash2 className="h-4 w-4" /></button>
                      </div>
                    )
                  })}
                </div>
              )}
            </Panel>
          )}

          {step === 2 && (
            <>
              <Panel title="3. Shipping and other costs">
                <div className="grid gap-4 sm:grid-cols-2">
                  <AInput label="Shipping / freight (Rs.)" inputMode="decimal" value={shipping} onChange={(e) => setShipping(e.target.value.replace(/[^\d.]/g, ''))} placeholder="0" />
                  <AInput label="Other costs (Rs.)" inputMode="decimal" value={other} onChange={(e) => setOther(e.target.value.replace(/[^\d.]/g, ''))} placeholder="Customs, bank charges, packaging" />
                  <ATextarea label="Notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Other costs: customs clearance" className="sm:col-span-2" />
                </div>
                <p className="mt-3 text-xs text-plum-soft">Extra costs are shared across the products by value to work out the true cost per unit. Profit reports use this landed cost.</p>
              </Panel>

              <Panel title="Has the stock arrived?">
                <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Stock status">
                  {[
                    { v: true, icon: PackageCheck, t: 'Yes, received now', d: `Adds ${purchaseUnits(parsed)} units to inventory straight away.` },
                    { v: false, icon: Truck, t: 'No, still on the way', d: 'Saved as an open order. Receive it when it arrives.' },
                  ].map(({ v, icon: Icon, t, d }) => (
                    <label key={t} className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition-colors duration-150 ${receive === v ? 'border-pink bg-blush-soft/60' : 'border-line hover:border-plum/20'}`}>
                      <input type="radio" name="receive" className="sr-only" checked={receive === v} onChange={() => setReceive(v)} />
                      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${receive === v ? 'text-pink' : 'text-plum-soft'}`} />
                      <span><b className="block text-sm">{t}</b><span className="text-xs text-plum-soft">{d}</span></span>
                    </label>
                  ))}
                </div>
              </Panel>

              <Panel title="Review" pad={false}>
                <ul className="divide-y divide-line">
                  {parsed.items.map((l) => {
                    const p = findProduct(l.product)
                    const before = shop.stock[p.id] ?? 0
                    return (
                      <li key={l.product} className="flex items-center gap-3 px-5 py-3 text-sm">
                        <img src={p.image} alt="" className="h-9 w-9 rounded-lg object-cover" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-bold">{p.name}</div>
                          <div className="text-xs text-plum-soft">{l.qty} × {rs(l.cost)} · landed {rs(landedCost(parsed, l))}/unit</div>
                        </div>
                        {receive && <span className="hidden text-xs text-plum-soft sm:block">Stock {before} → <b className="text-success">{before + l.qty}</b></span>}
                        <b>{rs(l.qty * l.cost)}</b>
                      </li>
                    )
                  })}
                </ul>
              </Panel>
            </>
          )}

          {error && <p className="rounded-lg bg-[#FFF2F4] px-4 py-3 text-sm font-bold text-danger" role="alert">{error}</p>}

          <div className="flex justify-between gap-2">
            <AdminBtn variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft className="h-4 w-4" /> Back</AdminBtn>
            {step < 2
              ? <AdminBtn onClick={next}>Continue <ArrowRight className="h-4 w-4" /></AdminBtn>
              : <AdminBtn onClick={record}><Check className="h-4 w-4" /> {receive ? 'Record & update stock' : 'Record purchase'}</AdminBtn>}
          </div>
        </div>

        <div className="xl:sticky xl:top-0 xl:self-start">
          <Panel title="Purchase total">
            <div className="text-sm">
              <div className="text-xs font-bold text-plum-soft">Supplier</div>
              <div className="font-bold">{sup?.name ?? <span className="text-plum-soft">Not chosen yet</span>}</div>
              <div className="mt-0.5 text-xs text-plum-soft">{date ? fmtDate(date) : ''}{ref && ` · ${ref}`}</div>
            </div>
            <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
              <Row k={`Products (${purchaseUnits(parsed)} units)`} v={rs(purchaseSubtotal(parsed))} />
              <Row k="Shipping" v={rs(parsed.shipping)} />
              <Row k="Other costs" v={rs(parsed.other)} />
              <div className="flex items-baseline justify-between border-t border-line pt-3"><dt className="font-bold">Total</dt><dd className="font-display text-2xl font-semibold">{rs(purchaseTotal(parsed))}</dd></div>
            </dl>
          </Panel>
        </div>
      </div>

      <ConfirmDialog open={leaving} onClose={() => setLeaving(false)} title="Discard this purchase?" confirmLabel="Discard" onConfirm={() => shop.navigate('purchases')}>
        You haven’t recorded it yet. The supplier and products you’ve entered will be lost.
      </ConfirmDialog>
    </AdminShell>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-3"><dt className="text-plum-soft">{k}</dt><dd className="font-bold">{v}</dd></div>
}

/* ------------------------------------------------------------------ */
/* Detail                                                              */
/* ------------------------------------------------------------------ */

function PurchaseDetail({ id }: { id: string }) {
  const shop = useShop()
  const po = shop.purchases.find((p) => p.id === id)
  const [confirm, setConfirm] = useState<'receive' | 'cancel' | null>(null)

  if (!po) {
    return (
      <AdminShell active="purchases" title="Purchase not found" actions={<AdminBtn variant="ghost" onClick={() => shop.navigate('purchases')}><ArrowLeft className="h-4 w-4" /> Purchases</AdminBtn>}>
        <Panel><EmptyState icon={ReceiptText} title={`We couldn’t find ${id}`} action={<AdminBtn onClick={() => shop.navigate('purchases')}>Back to purchases</AdminBtn>}>It may have been removed, or the link is wrong.</EmptyState></Panel>
      </AdminShell>
    )
  }

  const sup = shop.suppliers.find((s) => s.id === po.supplier)
  const units = purchaseUnits(po)
  const steps = [
    { label: 'Purchase recorded', date: po.date, done: true },
    po.status === 'Cancelled' ? { label: 'Cancelled', date: '', done: true } : { label: 'Stock received', date: po.received ?? 'Waiting for delivery', done: po.status === 'Received' },
  ]

  return (
    <AdminShell
      active="purchases"
      title={po.id}
      subtitle={`${sup?.name ?? 'Unknown supplier'} · ${po.date}`}
      actions={<>
        <AdminBtn variant="ghost" onClick={() => shop.navigate('purchases')}><ArrowLeft className="h-4 w-4" /> Purchases</AdminBtn>
        <AdminBtn variant="outline" onClick={() => printPurchase(po, sup)}><Printer className="h-4 w-4" /> Print</AdminBtn>
        {po.status === 'Ordered' && <>
          <AdminBtn variant="outline" onClick={() => setConfirm('cancel')}><CircleSlash className="h-4 w-4" /> Cancel order</AdminBtn>
          <AdminBtn onClick={() => setConfirm('receive')}><PackageCheck className="h-4 w-4" /> Mark as received</AdminBtn>
        </>}
      </>}
    >
      {po.status === 'Ordered' && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-sky bg-sky/15 p-4 text-sm">
          <Truck className="h-5 w-5 text-[#1E5D80]" />
          <span className="flex-1"><b>This order is on its way.</b> When it arrives, mark it as received to add {units} units to inventory.</span>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <Panel title="Items" pad={false} action={<StatusBadge status={po.status} />}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-cream/40"><tr><Th>Product</Th><Th className="text-right">Qty</Th><Th className="text-right">Unit cost</Th><Th className="text-right">Landed / unit</Th><Th className="text-right">Line total</Th><Th className="text-right">In stock now</Th></tr></thead>
              <tbody>
                {po.items.map((l: PurchaseLine) => {
                  const p = findProduct(l.product)
                  const landed = landedCost(po, l)
                  const margin = Math.round(((p.price - landed) / p.price) * 100)
                  return (
                    <tr key={l.product} className="border-b border-line last:border-0">
                      <Td>
                        <div className="flex items-center gap-2.5">
                          <img src={p.image} alt="" className="h-10 w-10 rounded-lg object-cover" />
                          <div><button onClick={() => shop.navigate('product-edit', { mode: 'edit', id: p.id })} className="font-bold hover:text-pink">{p.name}</button><div className="font-mono text-xs text-plum-soft">{skuOf(p.id)}</div></div>
                        </div>
                      </Td>
                      <Td className="text-right font-bold">{l.qty}</Td>
                      <Td className="text-right">{rs(l.cost)}</Td>
                      <Td className="text-right"><div className="font-bold">{rs(landed)}</div><div className={`text-xs ${margin < 30 ? 'text-warning' : 'text-success'}`}>{margin}% margin at {rs(p.price)}</div></Td>
                      <Td className="text-right font-bold">{rs(l.qty * l.cost)}</Td>
                      <Td className="text-right"><button onClick={() => shop.navigate('inventory', { tab: 'adjust', id: p.id })} className="font-bold text-purple hover:underline">{shop.stock[p.id] ?? 0}</button></Td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <dl className="ml-auto max-w-xs space-y-2 border-t border-line p-5 text-sm">
            <Row k={`Products (${units} units)`} v={rs(purchaseSubtotal(po))} />
            <Row k="Shipping" v={rs(po.shipping)} />
            <Row k="Other costs" v={rs(po.other)} />
            <div className="flex items-baseline justify-between border-t border-line pt-3"><dt className="font-bold">Total</dt><dd className="font-display text-2xl font-semibold">{rs(purchaseTotal(po))}</dd></div>
          </dl>
        </Panel>

        <div className="space-y-5">
          <Panel title="Supplier">
            {sup ? (
              <div className="text-sm">
                <b className="block">{sup.name}</b>
                {sup.contact && <span className="text-plum-soft">{sup.contact}</span>}
                <div className="mt-3 space-y-1.5">
                  <a href={`tel:${sup.phone.replace(/\s/g, '')}`} className="flex items-center gap-2 hover:text-purple"><Phone className="h-4 w-4 text-plum-soft" />{sup.phone}</a>
                  {sup.email && <a href={`mailto:${sup.email}`} className="flex items-center gap-2 hover:text-purple"><Mail className="h-4 w-4 text-plum-soft" />{sup.email}</a>}
                </div>
                {sup.address && <p className="mt-3 text-xs text-plum-soft">{sup.address}</p>}
              </div>
            ) : <p className="text-sm text-plum-soft">This supplier was removed.</p>}
          </Panel>

          <Panel title="Details">
            <dl className="space-y-2 text-sm">
              <Row k="Purchase no." v={po.id} />
              <Row k="Supplier invoice" v={po.ref ?? '—'} />
              <Row k="Purchase date" v={po.date} />
              <Row k="Received" v={po.received ?? '—'} />
            </dl>
            <ol className="mt-5 space-y-3 border-t border-line pt-4">
              {steps.map((s) => (
                <li key={s.label} className="flex gap-3 text-sm">
                  <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${s.label === 'Cancelled' ? 'bg-plum/15 text-plum-soft' : s.done ? 'bg-mint text-success' : 'border-2 border-dashed border-plum/20'}`}>{s.done && (s.label === 'Cancelled' ? <CircleSlash className="h-3 w-3" /> : <Check className="h-3 w-3" />)}</span>
                  <span><b className="block">{s.label}</b><span className="text-xs text-plum-soft">{s.date}</span></span>
                </li>
              ))}
            </ol>
            {po.notes && <p className="mt-4 rounded-xl bg-cream/70 p-3 text-sm">{po.notes}</p>}
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        open={confirm === 'receive'}
        onClose={() => setConfirm(null)}
        title="Mark as received?"
        tone="primary"
        confirmLabel={`Add ${units} units to stock`}
        onConfirm={() => { shop.receivePurchase(po.id); shop.toast(`${po.id} received · ${units} units added to stock`) }}
      >
        Check the delivery against this list first. Each product’s stock goes up by the quantity ordered, and the change is logged in Inventory → Movement history.
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === 'cancel'}
        onClose={() => setConfirm(null)}
        title="Cancel this purchase order?"
        confirmLabel="Cancel order"
        onConfirm={() => { shop.cancelPurchase(po.id); shop.toast(`${po.id} cancelled`) }}
      >
        Stock won’t change. The order stays in your history marked as cancelled.
      </ConfirmDialog>
    </AdminShell>
  )
}

/** Opens a plain, printable purchase order in a new window. */
function printPurchase(po: Purchase, sup?: Supplier) {
  const w = window.open('', '_blank', 'width=820,height=900')
  if (!w) return
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))
  const rows = po.items.map((l) => {
    const p = findProduct(l.product)
    return `<tr><td>${esc(p.name)}<br><small>${skuOf(p.id)}</small></td><td class="r">${l.qty}</td><td class="r">${rs(l.cost)}</td><td class="r">${rs(l.qty * l.cost)}</td></tr>`
  }).join('')
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${po.id}</title><style>
    body{font-family:system-ui,sans-serif;color:#48234F;margin:40px;font-size:14px}
    h1{color:#FF2E93;margin:0;font-size:26px} .muted{color:#7A5A80}
    table{width:100%;border-collapse:collapse;margin-top:24px} th,td{padding:8px;border-bottom:1px solid #F1DCE6;text-align:left;vertical-align:top}
    th{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#7A5A80} .r{text-align:right} small{color:#7A5A80}
    .grid{display:flex;justify-content:space-between;gap:24px;margin-top:24px} .tot td{border:0;padding:4px 8px} .big td{font-size:18px;font-weight:700}
  </style></head><body>
    <div class="grid" style="margin:0"><div><h1>LIYONSA ♡</h1><div class="muted">Purchase order</div></div><div class="r"><b style="font-size:18px">${po.id}</b><div class="muted">${po.date}</div><div class="muted">${po.status}</div></div></div>
    <div class="grid"><div><div class="muted">Supplier</div><b>${esc(sup?.name ?? '')}</b><br>${esc(sup?.contact ?? '')}<br>${esc(sup?.phone ?? '')}<br>${esc(sup?.address ?? '')}</div>
    <div class="r"><div class="muted">Supplier invoice</div><b>${esc(po.ref ?? '—')}</b></div></div>
    <table><thead><tr><th>Product</th><th class="r">Qty</th><th class="r">Unit cost</th><th class="r">Total</th></tr></thead><tbody>${rows}</tbody></table>
    <table style="width:auto;margin-left:auto" class="tot"><tr><td class="muted">Products</td><td class="r">${rs(purchaseSubtotal(po))}</td></tr><tr><td class="muted">Shipping</td><td class="r">${rs(po.shipping)}</td></tr><tr><td class="muted">Other costs</td><td class="r">${rs(po.other)}</td></tr><tr class="big"><td>Total</td><td class="r">${rs(purchaseTotal(po))}</td></tr></table>
    ${po.notes ? `<p class="muted">${esc(po.notes)}</p>` : ''}
    <script>window.onload=()=>window.print()</script>
  </body></html>`)
  w.document.close()
}

export const args = {
  view: 'list',
  purchaseId: 'PO-0220',
  supplierId: '',
  status: 'All',
  state: 'ready',
}

export const argTypes = {
  view: { control: 'radio', options: ['list', 'new', 'detail'] },
  purchaseId: { control: 'select', options: ['PO-0220', 'PO-0219', 'PO-0218', 'PO-0215'] },
  supplierId: { control: 'select', options: ['', 's1', 's2', 's3', 's4'] },
  status: { control: 'radio', options: ['All', 'Ordered', 'Received', 'Cancelled'] },
  state: { control: 'radio', options: ['ready', 'loading'] },
}
