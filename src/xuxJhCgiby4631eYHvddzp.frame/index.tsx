import React, { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowRight, Boxes, ChevronDown, ChevronRight, ClipboardList, Download, History, Minus, PackageCheck, PackageX, Plus, RotateCcw, SlidersHorizontal, Undo2 } from 'lucide-react'
import { AdminShell, AdminBtn, AInput, ASelect, Panel, StatusBadge, Th, Td } from '../shared/admin/AdminShell'
import { ATextarea, EmptyState, FilterBar, Pagination, StatCard, Tabs, TableSkeleton, usePagination } from '../shared/admin/kit'
import { costOf, LOW_STOCK_THRESHOLD, skuOf, STOCK_MOVE_TYPES, StockMove, stockStatus, stockTotals, variantStock } from '../shared/admin/data'
import { collections, findProduct, products, rs } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>
type Tab = 'stock' | 'adjust' | 'history'

const catName = (id: string) => collections.find((c) => c.id === id)?.name ?? ''

export default function Inventory(props: Props) {
  const { tab: initialTab, productId, state } = { ...args, ...props }
  const shop = useShop()
  const [tab, setTab] = useState<Tab>(initialTab as Tab)
  const [selected, setSelected] = useState(productId)
  useEffect(() => setTab(initialTab as Tab), [initialTab])
  useEffect(() => setSelected(productId), [productId])

  const [loading, setLoading] = useState(state === 'loading')
  useEffect(() => {
    setLoading(state === 'loading')
    if (state !== 'loading') return
    const t = setTimeout(() => setLoading(false), 1200)
    return () => clearTimeout(t)
  }, [state])

  const onHand = (id: string) => shop.stock[id] ?? 0
  const units = products.reduce((s, p) => s + onHand(p.id), 0)
  const value = products.reduce((s, p) => s + onHand(p.id) * costOf(p.id), 0)
  const low = products.filter((p) => stockStatus(onHand(p.id)) === 'Low stock')
  const out = products.filter((p) => onHand(p.id) <= 0)
  const alerts = [...out, ...low].sort((a, b) => onHand(a.id) - onHand(b.id))

  const [statusFilter, setStatusFilter] = useState('Any status')
  const adjust = (id: string) => { setSelected(id); setTab('adjust') }

  return (
    <AdminShell
      active="inventory"
      title="Inventory"
      subtitle={`${products.length} SKUs · ${units.toLocaleString('en-LK')} units on hand`}
      actions={<>
        <AdminBtn variant="outline" onClick={() => shop.navigate('products')}><Boxes className="h-4 w-4" /> Products</AdminBtn>
        <AdminBtn onClick={() => setTab('adjust')}><SlidersHorizontal className="h-4 w-4" /> Adjust Stock</AdminBtn>
      </>}
    >
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Units on hand" value={units.toLocaleString('en-LK')} note={`Across ${products.length} SKUs`} />
        <StatCard label="Stock value (at cost)" value={rs(value)} note="On hand × cost price" />
        <StatCard label="Low stock" value={String(low.length)} note={`At or below ${LOW_STOCK_THRESHOLD} units`} tone="alert" onClick={() => { setStatusFilter('Low stock'); setTab('stock') }} />
        <StatCard label="Out of stock" value={String(out.length)} note="Customers can’t order these" tone="danger" onClick={() => { setStatusFilter('Out of stock'); setTab('stock') }} />
      </div>

      {alerts.length > 0 && tab !== 'adjust' && (
        <div className="mb-5 rounded-2xl border border-butter bg-[#FFFBE6] p-4" role="region" aria-label="Low-stock alerts">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#7A5A00]"><AlertTriangle className="h-4 w-4" /> {alerts.length} products need restocking</div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
            {alerts.map((p) => (
              <button key={p.id} onClick={() => adjust(p.id)} className="flex shrink-0 items-center gap-2 rounded-xl border border-butter/80 bg-white py-1.5 pl-1.5 pr-3 text-left text-sm transition-colors duration-150 hover:border-warning">
                <img src={p.image} alt="" className="h-8 w-8 rounded-lg object-cover" />
                <span className="max-w-[150px] truncate font-bold">{p.name}</span>
                <span className={`font-extrabold ${onHand(p.id) <= 0 ? 'text-danger' : 'text-warning'}`}>{onHand(p.id)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'stock', label: 'Stock levels', count: products.length },
          { id: 'adjust', label: 'Stock adjustments' },
          { id: 'history', label: 'Movement history', count: shop.moves.length },
        ]}
      />

      {tab === 'stock' && <StockLevels loading={loading} status={statusFilter} setStatus={setStatusFilter} onAdjust={adjust} />}
      {tab === 'adjust' && <Adjust selected={selected} setSelected={setSelected} onHistory={() => setTab('history')} />}
      {tab === 'history' && <MovementHistory loading={loading} />}
    </AdminShell>
  )
}

/* ------------------------------------------------------------------ */
/* Stock levels                                                        */
/* ------------------------------------------------------------------ */

function StockLevels({ loading, status, setStatus, onAdjust }: { loading: boolean; status: string; setStatus: (s: string) => void; onAdjust: (id: string) => void }) {
  const shop = useShop()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All categories')
  const [open, setOpen] = useState<string[]>([])

  const list = useMemo(() => products.filter((p) =>
    (cat === 'All categories' || catName(p.collection) === cat) &&
    (status === 'Any status' || stockStatus(shop.stock[p.id] ?? 0) === status) &&
    (!q || `${p.name} ${skuOf(p.id)}`.toLowerCase().includes(q.toLowerCase())),
  ).sort((a, b) => (shop.stock[a.id] ?? 0) - (shop.stock[b.id] ?? 0)), [q, cat, status, shop.stock])
  const pager = usePagination(list, 10)
  const toggle = (id: string) => setOpen(open.includes(id) ? open.filter((x) => x !== id) : [...open, id])

  return (
    <Panel pad={false}>
      <FilterBar search={q} onSearch={setQ} placeholder="Search product or SKU">
        <ASelect value={cat} onChange={(e) => setCat(e.target.value)} options={['All categories', ...collections.map((c) => c.name)]} className="w-full sm:w-44" aria-label="Category" />
        <ASelect value={status} onChange={(e) => setStatus(e.target.value)} options={['Any status', 'In stock', 'Low stock', 'Out of stock']} className="w-full sm:w-36" aria-label="Stock status" />
      </FilterBar>
      {loading ? <TableSkeleton rows={8} cols={8} /> : list.length === 0 ? (
        <EmptyState icon={Boxes} title="No SKUs match" action={<AdminBtn variant="outline" onClick={() => { setQ(''); setCat('All categories'); setStatus('Any status') }}>Clear filters</AdminBtn>}>Try a different search or filter.</EmptyState>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-cream/40">
                <tr>
                  <Th>Product</Th><Th>SKU</Th>
                  <Th className="text-right">Received</Th><Th className="text-right">Sold</Th><Th className="text-right">Damaged</Th><Th className="text-right">Returned</Th>
                  <Th className="text-right">On hand</Th><Th className="text-right">Value</Th><Th>Status</Th><Th className="text-right"><span className="sr-only">Actions</span></Th>
                </tr>
              </thead>
              <tbody>
                {pager.slice.map((p) => {
                  const n = shop.stock[p.id] ?? 0
                  const t = stockTotals(p.id, shop.moves)
                  const variants = variantStock(p.colours, n)
                  const expanded = open.includes(p.id)
                  return (
                    <React.Fragment key={p.id}>
                      <tr className="border-b border-line hover:bg-cream/40">
                        <Td>
                          <div className="flex items-center gap-2">
                            {variants.length ? (
                              <button onClick={() => toggle(p.id)} aria-expanded={expanded} aria-label={`${expanded ? 'Hide' : 'Show'} variants of ${p.name}`} className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-plum-soft hover:bg-cream">
                                {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                              </button>
                            ) : <span className="w-6 shrink-0" />}
                            <img src={p.image} alt="" className="h-9 w-9 rounded-lg object-cover" />
                            <div className="min-w-0">
                              <div className="max-w-[220px] truncate font-bold">{p.name}</div>
                              <div className="text-xs text-plum-soft">{catName(p.collection)}{variants.length ? ` · ${variants.length} variants` : ''}</div>
                            </div>
                          </div>
                        </Td>
                        <Td className="font-mono text-xs text-plum-soft">{skuOf(p.id)}</Td>
                        <Td className="text-right text-plum-soft">{t.received}</Td>
                        <Td className="text-right text-plum-soft">{t.sold}</Td>
                        <Td className={`text-right ${t.damaged ? 'text-danger' : 'text-plum-soft'}`}>{t.damaged}</Td>
                        <Td className="text-right text-plum-soft">{t.returned}</Td>
                        <Td className={`text-right text-base font-extrabold ${n <= 0 ? 'text-danger' : n <= LOW_STOCK_THRESHOLD ? 'text-warning' : ''}`}>{n}</Td>
                        <Td className="text-right text-plum-soft">{rs(n * costOf(p.id))}</Td>
                        <Td><StatusBadge status={stockStatus(n)} /></Td>
                        <Td className="text-right"><AdminBtn variant="outline" className="h-8 px-2.5" onClick={() => onAdjust(p.id)}>Adjust</AdminBtn></Td>
                      </tr>
                      {expanded && variants.map((v, i) => (
                        <tr key={v.name} className="border-b border-line bg-cream/30 text-xs">
                          <Td className="pl-[76px] font-bold">{v.name}</Td>
                          <Td className="font-mono text-plum-soft">{skuOf(p.id)}-{i + 1}</Td>
                          <td colSpan={4} className="px-4 py-3 text-plum-soft">Variant share of on-hand stock</td>
                          <Td className="text-right text-sm font-extrabold">{v.stock}</Td>
                          <Td className="text-right text-plum-soft">{rs(v.stock * costOf(p.id))}</Td>
                          <Td><StatusBadge status={stockStatus(v.stock, Math.ceil(LOW_STOCK_THRESHOLD / variants.length))} /></Td>
                          <Td />
                        </tr>
                      ))}
                    </React.Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
          <Pagination {...pager} />
        </>
      )}
    </Panel>
  )
}

/* ------------------------------------------------------------------ */
/* Stock adjustments                                                   */
/* ------------------------------------------------------------------ */

type Kind = 'Received' | 'Damaged' | 'Returned' | 'Count'
const KINDS: { id: Kind; label: string; hint: string; icon: React.ComponentType<{ className?: string }>; sign: 1 | -1 | 0; ref: string }[] = [
  { id: 'Received', label: 'Stock received', hint: 'New stock arrived from a supplier', icon: PackageCheck, sign: 1, ref: 'PO number, e.g. PO-0220' },
  { id: 'Damaged', label: 'Damaged / lost', hint: 'Remove items you can’t sell', icon: PackageX, sign: -1, ref: 'Reason, e.g. Broken clasp' },
  { id: 'Returned', label: 'Customer return', hint: 'Returned item is back on the shelf', icon: RotateCcw, sign: 1, ref: 'Order number, e.g. LY-10425' },
  { id: 'Count', label: 'Stock count', hint: 'Set the quantity you counted', icon: ClipboardList, sign: 0, ref: 'e.g. Monthly stock count' },
]

function Adjust({ selected, setSelected, onHistory }: { selected: string; setSelected: (id: string) => void; onHistory: () => void }) {
  const shop = useShop()
  const [kind, setKind] = useState<Kind>('Received')
  const [qty, setQty] = useState('')
  const [ref, setRef] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const p = findProduct(selected)
  const current = shop.stock[p.id] ?? 0
  const k = KINDS.find((x) => x.id === kind)!
  const n = Number(qty)
  const valid = qty !== '' && Number.isInteger(n) && n >= 0
  const delta = !valid ? 0 : kind === 'Count' ? n - current : k.sign * n
  const next = current + delta

  useEffect(() => { setError('') }, [selected, kind, qty])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!valid || (kind !== 'Count' && n === 0)) return setError(kind === 'Count' ? 'Enter the quantity you counted (0 or more).' : 'Enter a quantity of 1 or more.')
    if (kind === 'Damaged' && n > current) return setError(`Only ${current} on hand. You can’t remove more than that.`)
    if (kind === 'Count' && delta === 0) return setError(`The count matches what’s recorded (${current}). Nothing to change.`)
    if (kind !== 'Count' && kind !== 'Damaged' && !ref.trim()) return setError(kind === 'Received' ? 'Add the purchase order number so the stock can be traced.' : 'Add the order number for this return.')
    const type: StockMove['type'] = kind === 'Count' ? 'Adjustment' : kind
    shop.adjustStock({ product: p.id, type, qty: delta, ref: ref.trim() || (kind === 'Count' ? 'Stock count' : 'Damaged in storage'), note: note.trim() || undefined })
    shop.toast(`${p.name}: ${current} → ${next} units`)
    setQty(''); setRef(''); setNote('')
  }

  const manual = shop.moves.filter((m) => m.type !== 'Sold').slice(0, 6)
  const [undone, setUndone] = useState<string[]>([])
  const undo = (m: StockMove) => {
    setUndone([...undone, m.id])
    shop.adjustStock({ product: m.product, type: 'Adjustment', qty: -m.qty, ref: `Undo ${m.type.toLowerCase()} (${m.ref})` })
    shop.toast('Adjustment reversed')
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
      <Panel title="New stock adjustment">
        <form onSubmit={submit} className="space-y-5" noValidate>
          <ASelect
            label="Product"
            value={`${p.name} · ${skuOf(p.id)}`}
            onChange={(e) => setSelected(products.find((x) => `${x.name} · ${skuOf(x.id)}` === e.target.value)!.id)}
            options={products.map((x) => `${x.name} · ${skuOf(x.id)}`)}
          />

          <fieldset>
            <legend className="mb-1.5 text-xs font-bold text-plum-soft">What happened?</legend>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {KINDS.map(({ id, label, hint, icon: Icon }) => (
                <label key={id} className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-3 transition-colors duration-150 ${kind === id ? 'border-pink bg-blush-soft/60' : 'border-line hover:border-plum/20'}`}>
                  <input type="radio" name="kind" value={id} checked={kind === id} onChange={() => setKind(id)} className="sr-only" />
                  <Icon className={`h-4 w-4 ${kind === id ? 'text-pink' : 'text-plum-soft'}`} />
                  <span className="text-sm font-bold">{label}</span>
                  <span className="text-xs leading-snug text-plum-soft">{hint}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1 block text-xs font-bold text-plum-soft">{kind === 'Count' ? 'Counted quantity *' : 'Quantity *'}</span>
              <div className="flex">
                {kind !== 'Count' && <button type="button" onClick={() => setQty(String(Math.max(0, (Number(qty) || 0) - 1)))} className="grid h-10 w-10 shrink-0 place-items-center rounded-l-lg border border-r-0 border-line hover:bg-cream" aria-label="Decrease"><Minus className="h-4 w-4" /></button>}
                <input inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/[^\d]/g, ''))} placeholder={kind === 'Count' ? String(current) : '0'} aria-invalid={!!error} className={`h-10 w-full min-w-0 border border-line px-3 text-center text-sm font-bold outline-none focus:border-pink focus:ring-2 focus:ring-pink/10 ${kind === 'Count' ? 'rounded-lg' : ''}`} />
                {kind !== 'Count' && <button type="button" onClick={() => setQty(String((Number(qty) || 0) + 1))} className="grid h-10 w-10 shrink-0 place-items-center rounded-r-lg border border-l-0 border-line hover:bg-cream" aria-label="Increase"><Plus className="h-4 w-4" /></button>}
              </div>
            </div>
            <AInput label={kind === 'Received' || kind === 'Returned' ? 'Reference *' : 'Reference'} value={ref} onChange={(e) => setRef(e.target.value)} placeholder={k.ref} />
          </div>
          <ATextarea label="Note (optional)" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything the team should know" />

          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-cream/70 p-4">
            <div className="text-center"><div className="text-xs font-bold text-plum-soft">Now</div><div className="font-display text-2xl font-semibold">{current}</div></div>
            <ArrowRight className="h-4 w-4 text-plum-soft" />
            <div className="text-center"><div className="text-xs font-bold text-plum-soft">After</div><div className={`font-display text-2xl font-semibold ${next <= 0 ? 'text-danger' : next <= LOW_STOCK_THRESHOLD ? 'text-warning' : ''}`}>{valid ? Math.max(0, next) : '—'}</div></div>
            {valid && delta !== 0 && <span className={`rounded-full px-2.5 py-1 text-sm font-extrabold ${delta > 0 ? 'bg-mint/50 text-success' : 'bg-[#FFD9DF] text-danger'}`}>{delta > 0 ? '+' : ''}{delta}</span>}
            {valid && <span className="ml-auto"><StatusBadge status={stockStatus(Math.max(0, next))} /></span>}
          </div>

          {error && <p className="rounded-lg bg-[#FFF2F4] px-3 py-2 text-sm font-bold text-danger" role="alert">{error}</p>}
          <div className="flex justify-end gap-2">
            <AdminBtn type="button" variant="ghost" onClick={() => { setQty(''); setRef(''); setNote('') }}>Reset</AdminBtn>
            <AdminBtn type="submit">Save adjustment</AdminBtn>
          </div>
        </form>
      </Panel>

      <div className="space-y-5">
        <Panel>
          <div className="flex gap-3">
            <img src={p.image} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
            <div className="min-w-0">
              <div className="font-bold">{p.name}</div>
              <div className="font-mono text-xs text-plum-soft">{skuOf(p.id)} · {catName(p.collection)}</div>
              <div className="mt-1.5"><StatusBadge status={stockStatus(current)} /></div>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
            <div className="rounded-xl bg-cream/70 p-2"><dt className="text-xs text-plum-soft">On hand</dt><dd className="font-extrabold">{current}</dd></div>
            <div className="rounded-xl bg-cream/70 p-2"><dt className="text-xs text-plum-soft">Alert at</dt><dd className="font-extrabold">{LOW_STOCK_THRESHOLD}</dd></div>
            <div className="rounded-xl bg-cream/70 p-2"><dt className="text-xs text-plum-soft">Value</dt><dd className="truncate font-extrabold">{rs(current * costOf(p.id))}</dd></div>
          </dl>
          {!!p.colours?.length && (
            <div className="mt-3 text-xs text-plum-soft">Variants: {variantStock(p.colours, current).map((v) => `${v.name} ${v.stock}`).join(' · ')}</div>
          )}
        </Panel>

        <Panel title="Recent adjustments" pad={false} action={<button onClick={onHistory} className="text-sm font-bold text-purple hover:underline">Full history</button>}>
          {manual.length === 0 ? <p className="p-5 text-sm text-plum-soft">No manual adjustments yet.</p> : (
            <ul className="divide-y divide-line">
              {manual.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold">{findProduct(m.product).name}</div>
                    <div className="truncate text-xs text-plum-soft">{m.date} · {m.ref}{m.note ? ` · ${m.note}` : ''}</div>
                  </div>
                  <StatusBadge status={m.type} />
                  <span className={`w-10 text-right font-extrabold ${m.qty > 0 ? 'text-success' : 'text-danger'}`}>{m.qty > 0 ? '+' : ''}{m.qty}</span>
                  {/^m\d{6,}/.test(m.id) && !m.ref.startsWith('Undo') && !undone.includes(m.id) && !shop.purchases.some((p) => p.id === m.ref) && (
                    <button onClick={() => undo(m)} className="grid h-8 w-8 place-items-center rounded-md text-plum-soft hover:bg-cream hover:text-plum" aria-label="Undo this adjustment" title="Undo"><Undo2 className="h-4 w-4" /></button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Movement history                                                    */
/* ------------------------------------------------------------------ */

function MovementHistory({ loading }: { loading: boolean }) {
  const shop = useShop()
  const [q, setQ] = useState('')
  const [type, setType] = useState('All types')
  const list = useMemo(() => shop.moves.filter((m) =>
    (type === 'All types' || m.type === type) &&
    (!q || `${findProduct(m.product).name} ${skuOf(m.product)} ${m.ref} ${m.by}`.toLowerCase().includes(q.toLowerCase())),
  ), [shop.moves, q, type])
  const pager = usePagination(list, 12)
  const net = list.reduce((s, m) => s + m.qty, 0)

  const exportCsv = () => {
    const rows = [['Date', 'Product', 'SKU', 'Type', 'Quantity', 'Reference', 'Note', 'By'], ...list.map((m) => [m.date, findProduct(m.product).name, skuOf(m.product), m.type, String(m.qty), m.ref, m.note ?? '', m.by])]
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'liyonsa-stock-movements.csv'
    a.click()
    URL.revokeObjectURL(a.href)
    shop.toast(`Exported ${list.length} movements`)
  }

  return (
    <Panel pad={false}>
      <FilterBar search={q} onSearch={setQ} placeholder="Search product, SKU, reference">
        <ASelect value={type} onChange={(e) => setType(e.target.value)} options={['All types', ...STOCK_MOVE_TYPES]} className="w-full sm:w-40" aria-label="Movement type" />
        <AdminBtn variant="outline" className="h-10" onClick={exportCsv} disabled={!list.length}><Download className="h-4 w-4" /> Export CSV</AdminBtn>
      </FilterBar>
      {loading ? <TableSkeleton rows={8} cols={6} /> : list.length === 0 ? (
        <EmptyState icon={History} title="No movements found" action={<AdminBtn variant="outline" onClick={() => { setQ(''); setType('All types') }}>Clear filters</AdminBtn>}>Stock movements are logged whenever stock is received, sold, damaged, returned or counted.</EmptyState>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-cream/40"><tr><Th>Date</Th><Th>Product</Th><Th>SKU</Th><Th>Type</Th><Th className="text-right">Qty</Th><Th>Reference</Th><Th>By</Th></tr></thead>
              <tbody>
                {pager.slice.map((m) => {
                  const p = findProduct(m.product)
                  const isOrder = /^LY-\d+/.test(m.ref)
                  const isPurchase = shop.purchases.some((p) => p.id === m.ref)
                  return (
                    <tr key={m.id} className="border-b border-line last:border-0 hover:bg-cream/40">
                      <Td className="text-plum-soft">{m.date}</Td>
                      <Td><div className="flex items-center gap-2"><img src={p.image} alt="" className="h-8 w-8 rounded-lg object-cover" /><span className="max-w-[200px] truncate font-bold">{p.name}</span></div></Td>
                      <Td className="font-mono text-xs text-plum-soft">{skuOf(p.id)}</Td>
                      <Td><StatusBadge status={m.type} /></Td>
                      <Td className={`text-right font-extrabold ${m.qty > 0 ? 'text-success' : 'text-danger'}`}>{m.qty > 0 ? '+' : ''}{m.qty}</Td>
                      <Td className="whitespace-normal">
                        {isOrder ? <button onClick={() => shop.navigate('order', { id: m.ref })} className="font-bold text-purple hover:underline">{m.ref}</button>
                          : isPurchase ? <button onClick={() => shop.navigate('purchases', { id: m.ref })} className="font-bold text-purple hover:underline">{m.ref}</button>
                          : <span>{m.ref}</span>}
                        {m.note && <div className="text-xs text-plum-soft">{m.note}</div>}
                      </Td>
                      <Td className="text-plum-soft">{m.by}</Td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end border-t border-line px-4 py-2 text-xs text-plum-soft">Net change in this view: <b className={`ml-1 ${net >= 0 ? 'text-success' : 'text-danger'}`}>{net > 0 ? '+' : ''}{net} units</b></div>
          <Pagination {...pager} />
        </>
      )}
    </Panel>
  )
}

export const args = {
  tab: 'stock',
  productId: 'bunny-bag-charm',
  state: 'ready',
}

export const argTypes = {
  tab: { control: 'radio', options: ['stock', 'adjust', 'history'] },
  productId: { control: 'select', options: ['bunny-bag-charm', 'teddy-gift-box', 'mini-travel-pouch', 'satin-scrunchie'] },
  state: { control: 'radio', options: ['ready', 'loading'] },
}
