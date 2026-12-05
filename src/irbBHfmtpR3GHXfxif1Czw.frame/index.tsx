import React, { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Download, Info, Plus, Receipt, Trash2 } from 'lucide-react'
import { AdminShell, AdminBtn, AInput, ASelect, Modal, Panel, Th, Td } from '../shared/admin/AdminShell'
import { ConfirmDialog, EmptyState, SearchInput, Tabs } from '../shared/admin/kit'
import { BarList, ColumnChart, Kpi, SegmentedBar, SERIES } from '../shared/admin/charts'
import {
  Bucket, bucketize, categorySales, COURIER_PER_ORDER, EXPENSE_CATEGORIES, Expense, ExpenseCategory, GATEWAY_FEE,
  landedUnitCost, PACKAGING_PER_ORDER, pctChange, productSales, RANGES, RangeId, rangeDays, REPORT_END, reportIso, summarise,
} from '../shared/admin/reports'
import { collections, products, rs } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>
type Tab = 'sales' | 'products' | 'profit'

const NEUTRAL = '#7A5A80'
const pct = (n: number) => `${n.toFixed(1)}%`
const defaultBucket = (r: RangeId): Bucket => (r === '7d' || r === '30d' ? 'day' : r === '90d' ? 'week' : 'month')
const fmtDay = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

function download(name: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

export default function Reports(props: Props) {
  const { tab: initialTab, range: initialRange } = { ...args, ...props }
  const shop = useShop()
  const [tab, setTab] = useState<Tab>(initialTab as Tab)
  const [range, setRange] = useState<RangeId>(initialRange as RangeId)
  useEffect(() => setTab(initialTab as Tab), [initialTab])
  useEffect(() => setRange(initialRange as RangeId), [initialRange])

  const { days, prev } = useMemo(() => rangeDays(range), [range])
  const now = useMemo(() => summarise(days, shop.expenses), [days, shop.expenses])
  const before = useMemo(() => (prev.length ? summarise(prev, shop.expenses) : null), [prev, shop.expenses])
  const change = (k: 'sales' | 'orders' | 'aov' | 'discounts' | 'net' | 'grossProfit' | 'opex' | 'revenue') => (before ? pctChange(now[k], before[k]) : null)
  const period = `${fmtDay(days[0].date)} – ${fmtDay(days[days.length - 1].date)}`

  const exportCsv = () => {
    const tag = `${reportIso(days[0].date)}_${reportIso(days[days.length - 1].date)}`
    if (tab === 'sales') {
      download(`liyonsa-sales_${tag}.csv`, [['Date', 'Orders', 'Net sales (LKR)', 'Discounts (LKR)', 'Cash on Delivery (LKR)', 'Online (LKR)', 'Delivery charged (LKR)'], ...days.map((d) => [reportIso(d.date), d.orders, d.sales, d.discounts, d.cod, d.online, d.deliveryCharged])])
    } else if (tab === 'products') {
      download(`liyonsa-product-sales_${tag}.csv`, [['Product', 'Category', 'Units', 'Sales (LKR)', 'Cost (LKR)', 'Profit (LKR)'], ...productSales(days).map((r) => [r.product.name, collections.find((c) => c.id === r.product.collection)?.name ?? '', r.units, r.revenue, r.cost, r.profit])])
    } else {
      download(`liyonsa-profit_${tag}.csv`, [['Line', 'Amount (LKR)'], ['Net product sales', now.sales], ['Delivery charges collected', now.delivery], ['Total revenue', now.revenue], ['Cost of goods sold', -now.cogs], ...Object.entries(now.byCategory).map(([k, v]) => [k, -v]), ['Net profit', now.net]])
    }
    shop.toast('Report downloaded')
  }

  return (
    <AdminShell
      active="reports"
      title="Reports"
      subtitle={period}
      actions={<>
        <ASelect value={RANGES.find((r) => r.id === range)!.label} onChange={(e) => setRange(RANGES.find((r) => r.label === e.target.value)!.id)} options={RANGES.map((r) => r.label)} className="w-40" aria-label="Date range" />
        <AdminBtn variant="outline" onClick={exportCsv}><Download className="h-4 w-4" /> Export CSV</AdminBtn>
      </>}
    >
      <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: 'sales', label: 'Sales' }, { id: 'products', label: 'Products & stock' }, { id: 'profit', label: 'Profit' }]} />

      {tab === 'sales' && <SalesTab range={range} now={now} change={change} days={days} />}
      {tab === 'products' && <ProductsTab days={days} />}
      {tab === 'profit' && <ProfitTab range={range} now={now} change={change} days={days} />}

      <p className="mt-6 flex items-start gap-1.5 text-xs text-plum-soft"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Sample reporting data up to {fmtDay(REPORT_END)}, matching the sample orders. Sales exclude cancelled and returned orders. All amounts in LKR.</p>
    </AdminShell>
  )
}

type Summary = ReturnType<typeof summarise>
type ChangeFn = (k: 'sales' | 'orders' | 'aov' | 'discounts' | 'net' | 'grossProfit' | 'opex' | 'revenue') => number | null

function Granularity({ value, onChange, range }: { value: Bucket; onChange: (b: Bucket) => void; range: RangeId }) {
  const opts: { id: Bucket; label: string; disabled?: boolean }[] = [
    { id: 'day', label: 'Daily', disabled: range === '180d' },
    { id: 'week', label: 'Weekly', disabled: range === '7d' },
    { id: 'month', label: 'Monthly', disabled: range === '7d' || range === '30d' },
  ]
  return (
    <div className="flex rounded-lg border border-line bg-cream/50 p-0.5" role="group" aria-label="Group by">
      {opts.map((o) => (
        <button key={o.id} disabled={o.disabled} onClick={() => onChange(o.id)} aria-pressed={value === o.id} className={`h-7 rounded-md px-2.5 text-xs font-bold transition-colors duration-150 disabled:opacity-35 ${value === o.id ? 'bg-white text-plum shadow-sm' : 'text-plum-soft hover:text-plum'}`}>{o.label}</button>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Sales                                                               */
/* ------------------------------------------------------------------ */

function SalesTab({ range, now, change, days }: { range: RangeId; now: Summary; change: ChangeFn; days: ReturnType<typeof rangeDays>['days'] }) {
  const shop = useShop()
  const [bucket, setBucket] = useState<Bucket>(defaultBucket(range))
  useEffect(() => setBucket(defaultBucket(range)), [range])
  const series = bucketize(days, bucket, (d) => d.sales)
  const orderSeries = bucketize(days, bucket, (d) => d.orders)
  const best = series.reduce((a, b) => (b.value > a.value ? b : a), series[0])
  const statuses = ['Pending', 'Confirmed', 'Processing', 'Packed', 'Dispatched', 'Delivered', 'Cancelled', 'Returned'] as const
  const statusCounts = statuses.map((s) => ({ s, n: days.reduce((t, d) => t + (d.statuses[s] ?? 0), 0) }))

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <Kpi hero label="Net sales" value={rs(now.sales)} change={change('sales')} note="vs previous period" />
        <Kpi label="Orders" value={now.orders.toLocaleString('en-LK')} change={change('orders')} note={`${now.completed} completed`} />
        <Kpi label="Average order value" value={rs(now.aov)} change={change('aov')} />
        <Kpi label="Discounts given" value={rs(now.discounts)} change={change('discounts')} goodWhenUp={false} note={`${pct((now.discounts / Math.max(1, now.gross)) * 100)} of gross sales`} />
      </div>

      <Panel title={`${bucket === 'day' ? 'Daily' : bucket === 'week' ? 'Weekly' : 'Monthly'} sales`} action={<Granularity value={bucket} onChange={setBucket} range={range} />}>
        <p className="-mt-1 mb-4 text-sm text-plum-soft">Best {bucket}: <b className="text-plum">{best.detail}</b> with <b className="text-plum">{rs(best.value)}</b></p>
        <ColumnChart data={series} color={SERIES.sales} format={rs} title="Net sales by period" extra={(i) => `${orderSeries[i].value} orders`} />
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Payment methods">
          <SegmentedBar format={rs} parts={[{ label: 'Cash on Delivery', value: now.cod, color: SERIES.sales }, { label: 'Online payment', value: now.online, color: SERIES.profit }]} />
          <p className="mt-4 text-xs text-plum-soft">Card payment fees ({(GATEWAY_FEE * 100).toFixed(1)}% sample rate) on online orders: <b className="text-plum">{rs(Math.round(now.online * GATEWAY_FEE))}</b>. COD cash is collected by the courier.</p>
        </Panel>
        <Panel title="Order status" action={<button onClick={() => shop.navigate('orders')} className="text-sm font-bold text-purple hover:underline">Orders</button>}>
          <BarList title="Orders by status" color={NEUTRAL} format={(n) => n.toLocaleString('en-LK')} rows={statusCounts.map(({ s, n }) => ({ key: s, label: s, value: n, sub: `${pct((n / Math.max(1, now.orders)) * 100)}` }))} />
        </Panel>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Products & stock                                                    */
/* ------------------------------------------------------------------ */

type SortKey = 'units' | 'revenue' | 'profit' | 'margin'

function ProductsTab({ days }: { days: ReturnType<typeof rangeDays>['days'] }) {
  const shop = useShop()
  const [sort, setSort] = useState<SortKey>('revenue')
  const [desc, setDesc] = useState(true)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All categories')
  const rows = useMemo(() => productSales(days), [days])
  const cats = useMemo(() => categorySales(days).sort((a, b) => b.revenue - a.revenue), [days])
  const total = rows.reduce((t, r) => t + r.revenue, 0)
  const units = rows.reduce((t, r) => t + r.units, 0)
  const top = [...rows].sort((a, b) => b.units - a.units)
  const catName = (id: string) => collections.find((c) => c.id === id)?.name ?? ''

  const margin = (r: (typeof rows)[number]) => (r.revenue ? r.profit / r.revenue : 0)
  const list = rows
    .filter((r) => (cat === 'All categories' || catName(r.product.collection) === cat) && (!q || r.product.name.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => (desc ? -1 : 1) * (sort === 'margin' ? margin(a) - margin(b) : a[sort] - b[sort]))

  const valuation = collections.map((c) => {
    const ps = products.filter((p) => p.collection === c.id)
    const onHand = ps.reduce((t, p) => t + (shop.stock[p.id] ?? 0), 0)
    const cost = ps.reduce((t, p) => t + (shop.stock[p.id] ?? 0) * landedUnitCost(p.id), 0)
    const retail = ps.reduce((t, p) => t + (shop.stock[p.id] ?? 0) * p.price, 0)
    return { c, onHand, cost, retail }
  })
  const vt = valuation.reduce((t, v) => ({ onHand: t.onHand + v.onHand, cost: t.cost + v.cost, retail: t.retail + v.retail }), { onHand: 0, cost: 0, retail: 0 })

  const SortTh = ({ k, children }: { k: SortKey; children: React.ReactNode }) => (
    <Th className="text-right">
      <button onClick={() => (sort === k ? setDesc(!desc) : (setSort(k), setDesc(true)))} className={`inline-flex items-center gap-1 uppercase ${sort === k ? 'text-plum' : ''}`} aria-sort={sort === k ? (desc ? 'descending' : 'ascending') : undefined}>
        {children}{sort === k && (desc ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
      </button>
    </Th>
  )

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Units sold" value={units.toLocaleString('en-LK')} note={`${rows.filter((r) => r.units > 0).length} products sold`} />
        <Kpi label="Best seller" value={top[0].product.name} note={`${top[0].units} units`} />
        <Kpi label="Top category" value={cats[0].collection.name} note={`${pct((cats[0].revenue / Math.max(1, total)) * 100)} of sales`} />
        <Kpi label="Stock value (at cost)" value={rs(vt.cost)} note={`${vt.onHand.toLocaleString('en-LK')} units on hand`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Sales by category">
          <BarList title="Sales by category" color={SERIES.sales} format={rs} rows={cats.map((c) => ({ key: c.collection.id, label: c.collection.name, value: c.revenue, sub: `${c.units} units`, onClick: () => setCat(c.collection.name) }))} />
        </Panel>
        <Panel title="Best sellers (units)">
          <BarList title="Best sellers by units sold" color={SERIES.sales} format={(n) => `${n.toLocaleString('en-LK')} units`} rows={top.slice(0, 6).map((r) => ({ key: r.product.id, label: r.product.name, value: r.units, onClick: () => shop.navigate('product-edit', { mode: 'edit', id: r.product.id }) }))} />
        </Panel>
      </div>

      <Panel title="Product sales" pad={false}>
        <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
          <SearchInput value={q} onChange={setQ} placeholder="Search products" />
          <ASelect value={cat} onChange={(e) => setCat(e.target.value)} options={['All categories', ...collections.map((c) => c.name)]} className="w-full sm:w-44" aria-label="Category" />
        </div>
        {list.length === 0 ? <EmptyState icon={Receipt} title="No products match">Try a different search or category.</EmptyState> : (
          <div className="max-h-[520px] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-[1] border-b border-line bg-cream"><tr><Th>Product</Th><Th>Category</Th><SortTh k="units">Units</SortTh><SortTh k="revenue">Sales</SortTh><Th className="text-right">Share</Th><SortTh k="profit">Profit</SortTh><SortTh k="margin">Margin</SortTh></tr></thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.product.id} className="border-b border-line last:border-0 hover:bg-cream/40">
                    <Td><div className="flex items-center gap-2"><img src={r.product.image} alt="" className="h-8 w-8 rounded-lg object-cover" /><span className="max-w-[220px] truncate font-bold">{r.product.name}</span></div></Td>
                    <Td className="text-plum-soft">{catName(r.product.collection)}</Td>
                    <Td className="text-right tabular-nums">{r.units}</Td>
                    <Td className="text-right font-bold tabular-nums">{rs(r.revenue)}</Td>
                    <Td className="text-right tabular-nums text-plum-soft">{pct((r.revenue / Math.max(1, total)) * 100)}</Td>
                    <Td className="text-right tabular-nums">{rs(r.profit)}</Td>
                    <Td className={`text-right font-bold tabular-nums ${margin(r) < 0.3 ? 'text-warning' : ''}`}>{pct(margin(r) * 100)}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="border-t border-line px-4 py-2.5 text-xs text-plum-soft">Profit here is product sales minus landed cost (cost price + freight). Expenses are in the Profit tab.</p>
      </Panel>

      <Panel title="Stock valuation" pad={false} action={<button onClick={() => shop.navigate('inventory')} className="text-sm font-bold text-purple hover:underline">Inventory</button>}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-line bg-cream/40"><tr><Th>Category</Th><Th className="text-right">Units on hand</Th><Th className="text-right">Value at cost</Th><Th className="text-right">Value at selling price</Th><Th className="text-right">Potential profit</Th></tr></thead>
            <tbody>
              {valuation.map((v) => (
                <tr key={v.c.id} className="border-b border-line">
                  <Td className="font-bold">{v.c.name}</Td>
                  <Td className="text-right tabular-nums">{v.onHand}</Td>
                  <Td className="text-right tabular-nums">{rs(v.cost)}</Td>
                  <Td className="text-right tabular-nums">{rs(v.retail)}</Td>
                  <Td className="text-right tabular-nums text-plum-soft">{rs(v.retail - v.cost)}</Td>
                </tr>
              ))}
              <tr className="bg-cream/50 font-extrabold">
                <Td>Total</Td><Td className="text-right tabular-nums">{vt.onHand}</Td><Td className="text-right tabular-nums">{rs(vt.cost)}</Td><Td className="text-right tabular-nums">{rs(vt.retail)}</Td><Td className="text-right tabular-nums">{rs(vt.retail - vt.cost)}</Td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="border-t border-line px-4 py-2.5 text-xs text-plum-soft">Uses current stock levels, so it reflects adjustments and purchases you’ve recorded.</p>
      </Panel>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Profit                                                              */
/* ------------------------------------------------------------------ */

const blankExpense = { date: reportIso(REPORT_END), category: 'Advertising' as ExpenseCategory, amount: '', note: '' }

function ProfitTab({ range, now, change, days }: { range: RangeId; now: Summary; change: ChangeFn; days: ReturnType<typeof rangeDays>['days'] }) {
  const shop = useShop()
  const [bucket, setBucket] = useState<Bucket>(defaultBucket(range))
  const [draft, setDraft] = useState<typeof blankExpense | null>(null)
  const [error, setError] = useState('')
  const [removing, setRemoving] = useState<Expense | null>(null)
  useEffect(() => setBucket(defaultBucket(range)), [range])

  const daily = useMemo(() => new Map(days.map((d) => [d, summarise([d], shop.expenses).net])), [days, shop.expenses])
  const series = bucketize(days, bucket, (d) => daily.get(d) ?? 0)
  const negative = series.some((s) => s.value < 0)
  const grossMargin = now.revenue ? (now.grossProfit / now.revenue) * 100 : 0
  const netMargin = now.revenue ? (now.net / now.revenue) * 100 : 0
  const expenseRows = Object.entries(now.byCategory).sort((a, b) => b[1] - a[1])
  const first = reportIso(days[0].date)

  const saveExpense = () => {
    if (!draft) return
    const amount = Number(draft.amount)
    if (!(amount > 0)) return setError('Enter an amount greater than 0.')
    if (!draft.date || draft.date > reportIso(REPORT_END)) return setError(`Choose a date on or before ${fmtDay(REPORT_END)}.`)
    if (!draft.note.trim()) return setError('Add a short description, e.g. “Facebook ads, June”.')
    shop.update({ expenses: [{ id: `e${Date.now()}`, date: draft.date, category: draft.category, amount, note: draft.note.trim() }, ...shop.expenses].sort((a, b) => b.date.localeCompare(a.date)) })
    shop.toast(`Expense of ${rs(amount)} recorded`)
    setDraft(null)
  }

  const Line = ({ label, value, strong, minus, sub }: { label: string; value: number; strong?: boolean; minus?: boolean; sub?: string }) => (
    <div className={`flex items-baseline justify-between gap-3 py-2 ${strong ? 'border-t border-line font-extrabold' : ''}`}>
      <dt className={strong ? '' : 'text-plum-soft'}>{label}{sub && <span className="ml-1.5 text-xs font-semibold text-plum-soft">{sub}</span>}</dt>
      <dd className="tabular-nums">{minus ? `− ${rs(value)}` : rs(value)}</dd>
    </div>
  )

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <Kpi hero label="Net profit" value={rs(now.net)} change={change('net')} note="after product cost & expenses" />
        <Kpi label="Gross profit" value={rs(now.grossProfit)} change={change('grossProfit')} note={`${pct(grossMargin)} margin`} />
        <Kpi label="Expenses" value={rs(now.opex)} change={change('opex')} goodWhenUp={false} note="courier, packaging, ads…" />
        <Kpi label="Net margin" value={pct(netMargin)} note="of total revenue" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1.3fr]">
        <Panel title="Profit statement">
          <dl className="text-sm">
            <Line label="Gross product sales" value={now.gross} />
            <Line label="Discounts" value={now.discounts} minus />
            <Line label="Net product sales" value={now.sales} strong />
            <Line label="Delivery charges collected" value={now.delivery} />
            <Line label="Total revenue" value={now.revenue} strong />
            <Line label="Cost of goods sold" value={now.cogs} minus sub="landed cost of items sold" />
            <Line label="Gross profit" value={now.grossProfit} strong sub={pct(grossMargin)} />
            {expenseRows.map(([k, v]) => <Line key={k} label={k} value={v} minus />)}
            <div className="mt-1 flex items-baseline justify-between gap-3 rounded-xl bg-lavender/25 px-3 py-3 font-extrabold">
              <dt>Net profit</dt><dd className="text-lg tabular-nums">{now.net < 0 ? `− ${rs(-now.net)}` : rs(now.net)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-plum-soft">Courier ({rs(COURIER_PER_ORDER)}/order), packaging ({rs(PACKAGING_PER_ORDER)}/order) and card fees are worked out from completed orders using sample rates. Other expenses are the ones you record below.</p>
        </Panel>

        <Panel title={`${bucket === 'day' ? 'Daily' : bucket === 'week' ? 'Weekly' : 'Monthly'} net profit`} action={<Granularity value={bucket} onChange={setBucket} range={range} />}>
          {negative && <p className="-mt-1 mb-3 text-xs font-bold text-warning">Some periods made a loss; they show as zero-height columns. See the table view for exact values.</p>}
          <ColumnChart data={series.map((s) => ({ ...s, value: Math.max(0, Math.round(s.value)) }))} color={SERIES.profit} format={rs} title="Net profit by period" extra={(i) => (series[i].value < 0 ? `Loss of ${rs(Math.round(-series[i].value))}` : undefined)} />
          <div className="mt-5 border-t border-line pt-4">
            <h3 className="mb-3 font-display text-sm font-semibold">Where the money goes</h3>
            <BarList title="Expenses by category" color={NEUTRAL} format={rs} rows={[{ key: 'cogs', label: 'Product cost', value: now.cogs }, ...expenseRows.map(([k, v]) => ({ key: k, label: k, value: v }))]} />
          </div>
        </Panel>
      </div>

      <Panel title="Recorded expenses" pad={false} action={<AdminBtn className="h-8" onClick={() => { setError(''); setDraft({ ...blankExpense }) }}><Plus className="h-4 w-4" /> Add expense</AdminBtn>}>
        {now.fixed.length === 0 ? (
          <EmptyState icon={Receipt} title="No expenses in this period" action={<AdminBtn variant="outline" onClick={() => { setError(''); setDraft({ ...blankExpense }) }}><Plus className="h-4 w-4" /> Add expense</AdminBtn>}>Record ads, website costs, stall fees and other spending so profit is accurate.</EmptyState>
        ) : (
          <div className="max-h-[420px] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 border-b border-line bg-cream"><tr><Th>Date</Th><Th>Category</Th><Th>Description</Th><Th className="text-right">Amount</Th><Th /></tr></thead>
              <tbody>
                {now.fixed.map((e) => (
                  <tr key={e.id} className="border-b border-line last:border-0 hover:bg-cream/40">
                    <Td className="text-plum-soft">{fmtDay(new Date(`${e.date}T00:00:00`))}</Td>
                    <Td>{e.category}</Td>
                    <Td className="whitespace-normal">{e.note}</Td>
                    <Td className="text-right font-bold tabular-nums">{rs(e.amount)}</Td>
                    <Td className="text-right"><button onClick={() => setRemoving(e)} className="grid h-8 w-8 place-items-center rounded-md text-plum-soft hover:bg-[#FFF2F4] hover:text-danger" aria-label={`Delete expense: ${e.note}`}><Trash2 className="h-4 w-4" /></button></Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Modal open={!!draft} onClose={() => setDraft(null)} title="Add expense" footer={<><AdminBtn variant="ghost" onClick={() => setDraft(null)}>Cancel</AdminBtn><AdminBtn onClick={saveExpense}>Save expense</AdminBtn></>}>
        {draft && (
          <div className="grid gap-4 sm:grid-cols-2">
            <AInput label="Date *" type="date" value={draft.date} min={first} max={reportIso(REPORT_END)} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
            <ASelect label="Category *" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as ExpenseCategory })} options={[...EXPENSE_CATEGORIES]} />
            <AInput label="Amount (Rs.) *" inputMode="numeric" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value.replace(/[^\d]/g, '') })} placeholder="0" />
            <AInput label="Description *" value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} placeholder="e.g. Facebook ads, June" />
            <p className="text-xs text-plum-soft sm:col-span-2">Don’t record stock purchases here: those are in Purchases and count as product cost when items sell.</p>
            {error && <p className="rounded-lg bg-[#FFF2F4] px-3 py-2 text-sm font-bold text-danger sm:col-span-2" role="alert">{error}</p>}
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!removing} onClose={() => setRemoving(null)} title="Delete this expense?" confirmLabel="Delete" onConfirm={() => { if (!removing) return; shop.update({ expenses: shop.expenses.filter((e) => e.id !== removing.id) }); shop.toast('Expense deleted') }}>
        {removing && <><b className="text-plum">{removing.note}</b> ({rs(removing.amount)}) will be removed and profit recalculated.</>}
      </ConfirmDialog>
    </div>
  )
}

export const args = {
  tab: 'sales',
  range: '30d',
}

export const argTypes = {
  tab: { control: 'radio', options: ['sales', 'products', 'profit'] },
  range: { control: 'radio', options: ['7d', '30d', '90d', '180d'] },
}
