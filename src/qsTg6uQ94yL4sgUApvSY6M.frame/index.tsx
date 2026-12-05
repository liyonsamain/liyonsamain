import React, { useState } from 'react'
import { AlertTriangle, ArrowUpRight, Download, Plus, TrendingUp } from 'lucide-react'
import { AdminShell, AdminBtn, Panel, StatusBadge, Th, Td } from '../shared/admin/AdminShell'
import { adminOrders, dailySales, LOW_STOCK_THRESHOLD, ORDER_STATUSES } from '../shared/admin/data'
import { products, rs } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function Dashboard(props: Props) {
  const { range: initialRange } = { ...args, ...props }
  const shop = useShop()
  const [range, setRange] = useState(initialRange)
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 30
  const series = dailySales.slice(-days)
  const total = series.reduce((a, b) => a + b, 0) * (range === '90d' ? 3 : 1)
  const max = Math.max(...series)
  const lowStock = products
    .map((p) => ({ ...p, stock: shop.stock[p.id] ?? p.stock }))
    .filter((p) => p.stock <= LOW_STOCK_THRESHOLD)
    .sort((a, b) => a.stock - b.stock)
  const statusCounts = ORDER_STATUSES.map((s) => [s, adminOrders.filter((o) => o.status === s).length + ({ Delivered: 38, Dispatched: 6, Processing: 3, Confirmed: 2, Packed: 2, Pending: 3, Cancelled: 2, Returned: 1 } as Record<string, number>)[s]] as const)
  const totalOrders = statusCounts.reduce((a, [, n]) => a + n, 0)

  return (
    <AdminShell
      active="dashboard"
      title="Good afternoon, Amaya ♡"
      subtitle="Here’s how LIYONSA is doing."
      actions={<><AdminBtn variant="outline"><Download className="h-4 w-4" /> Export</AdminBtn><AdminBtn onClick={() => shop.navigate('product-edit', { mode: 'add' })}><Plus className="h-4 w-4" /> Add Product</AdminBtn></>}
    >
      <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        {/* Primary: sales */}
        <Panel pad={false}>
          <div className="flex flex-wrap items-start justify-between gap-4 p-5 pb-0">
            <div>
              <p className="text-sm font-bold text-plum-soft">Total Sales</p>
              <p className="mt-1 font-display text-4xl font-semibold">{rs(total)}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-success"><TrendingUp className="h-4 w-4" /> +18.4% vs previous period</p>
            </div>
            <div className="flex rounded-lg bg-cream p-1">
              {['7d', '30d', '90d'].map((r) => (
                <button key={r} onClick={() => setRange(r)} className={`h-8 rounded-md px-3 text-xs font-extrabold transition-colors duration-150 ${range === r ? 'bg-white text-pink shadow-sm' : 'text-plum-soft hover:text-plum'}`}>{r === '7d' ? '7 days' : r === '30d' ? '30 days' : '90 days'}</button>
              ))}
            </div>
          </div>
          <div className="px-5 pb-5 pt-6">
            <div className="flex h-52 items-end gap-[3px] sm:gap-1.5">
              {series.map((v, i) => (
                <div key={i} className="group relative flex h-full flex-1 items-end">
                  <div className={`w-full rounded-t-md transition-colors duration-150 ${i === series.length - 1 ? 'bg-pink' : 'bg-blush group-hover:bg-pink/70'}`} style={{ height: `${(v / max) * 100}%` }} />
                  <span className="pointer-events-none absolute -top-8 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-plum px-2 py-1 text-[11px] font-bold text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100">{rs(v)}</span>
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[11px] font-semibold text-plum-soft"><span>{days} days ago</span><span>Today</span></div>
          </div>
        </Panel>

        {/* Order status */}
        <Panel title="Order status" action={<span className="text-xs font-bold text-plum-soft">{totalOrders} orders</span>}>
          <div className="flex items-center gap-5">
            <Donut parts={statusCounts.map(([, n]) => n)} />
            <ul className="flex-1 space-y-1.5 text-sm">
              {statusCounts.map(([s, n], i) => (
                <li key={s} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: DONUT[i] }} /><span className="flex-1 text-plum-soft">{s}</span><b>{n}</b></li>
              ))}
            </ul>
          </div>
        </Panel>
      </div>

      {/* Secondary metrics */}
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-5">
        <Metric label="Total Orders" value={String(totalOrders)} note="+12 this week" />
        <Metric label="Pending Orders" value="4" note="Needs confirming" tone="warn" onClick={() => shop.navigate('orders')} />
        <Metric label="Total Products" value={String(products.length)} note="6 categories" />
        <Metric label="Low Stock" value={String(lowStock.length)} note={`At or below ${LOW_STOCK_THRESHOLD}`} tone="alert" onClick={() => shop.navigate('inventory')} />
        <Metric label="Total Customers" value="214" note="+19 this month" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <Panel title="Recent orders" pad={false} action={<button onClick={() => shop.navigate('orders')} className="text-sm font-bold text-purple hover:underline">View all</button>}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-cream/40"><tr><Th>Order</Th><Th>Customer</Th><Th>Total</Th><Th>Payment</Th><Th>Status</Th></tr></thead>
              <tbody>
                {adminOrders.slice(0, 6).map((o) => (
                  <tr key={o.id} onClick={() => shop.navigate('order', { id: o.id })} className="cursor-pointer border-b border-line last:border-0 hover:bg-cream/50">
                    <Td className="font-bold">{o.id}</Td><Td>{o.customer}</Td><Td className="font-bold">{rs(o.total)}</Td><Td><StatusBadge status={o.pay} /></Td><Td><StatusBadge status={o.status} /></Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="space-y-5">
          <Panel title="Low-stock alerts" action={<button onClick={() => shop.navigate('inventory')} className="text-sm font-bold text-purple hover:underline">Inventory</button>}>
            <ul className="space-y-3">
              {lowStock.slice(0, 5).map((p) => (
                <li key={p.id}>
                  <button onClick={() => shop.navigate('inventory', { tab: 'adjust', id: p.id })} className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 py-1 text-left transition-colors duration-150 hover:bg-cream" title="Adjust stock">
                    <img src={p.image} alt="" className="h-9 w-9 rounded-lg object-cover" />
                    <span className="min-w-0 flex-1 truncate text-sm font-bold">{p.name}</span>
                    <span className={`inline-flex items-center gap-1 text-sm font-extrabold ${p.stock === 0 ? 'text-danger' : 'text-warning'}`}>{p.stock === 0 && <AlertTriangle className="h-3.5 w-3.5" />}{p.stock} left</span>
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel title="Top-selling products">
          <ol className="space-y-3">
            {TOP.map(([id, sold], i) => {
              const p = products.find((x) => x.id === id)!
              return (
                <li key={id} className="flex items-center gap-3">
                  <span className="w-4 text-sm font-extrabold text-plum-soft">{i + 1}</span>
                  <img src={p.image} alt="" className="h-9 w-9 rounded-lg object-cover" />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{p.name}</span><span className="block h-1.5 overflow-hidden rounded-full bg-cream"><span className="block h-full rounded-full bg-purple" style={{ width: `${(sold / TOP[0][1]) * 100}%` }} /></span></span>
                  <span className="w-20 text-right text-sm"><b>{sold}</b> <span className="text-plum-soft">sold</span></span>
                </li>
              )
            })}
          </ol>
        </Panel>
        <Panel title="Recent activity">
          <ul className="space-y-3.5">
            {ACTIVITY.map(([t, text]) => (
              <li key={text} className="flex gap-3 text-sm"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-pink" /><span className="flex-1">{text}</span><span className="shrink-0 text-xs text-plum-soft">{t}</span></li>
            ))}
          </ul>
        </Panel>
      </div>
    </AdminShell>
  )
}

export const args = {
  range: '30d',
}

export const argTypes = {
  range: { control: 'radio', options: ['7d', '30d', '90d'] },
}

function Metric({ label, value, note, tone, onClick }: { label: string; value: string; note: string; tone?: 'warn' | 'alert'; onClick?: () => void }) {
  const Comp = onClick ? 'button' : 'div'
  return (
    <Comp onClick={onClick} className={`rounded-2xl border p-4 text-left ${tone === 'alert' ? 'border-[#FFD0D8] bg-[#FFF2F4]' : tone === 'warn' ? 'border-butter bg-butter/20' : 'border-line bg-white'} ${onClick ? 'transition-[border-color] duration-150 hover:border-pink' : ''}`}>
      <p className="text-xs font-bold text-plum-soft">{label}</p>
      <p className="mt-1 flex items-center gap-1 font-display text-2xl font-semibold">{value}{onClick && <ArrowUpRight className="h-4 w-4 text-plum-soft" />}</p>
      <p className="text-xs text-plum-soft">{note}</p>
    </Comp>
  )
}

const DONUT = ['#FFE66D', '#D9B8FF', '#A9DDF8', '#FFC6E0', '#873BDA', '#2E8B63', '#C9B9CC', '#FF8A65']

function Donut({ parts }: { parts: number[] }) {
  const sum = parts.reduce((a, b) => a + b, 0)
  let acc = 0
  const r = 15.915
  return (
    <svg viewBox="0 0 42 42" className="h-32 w-32 shrink-0 -rotate-90">
      <circle cx="21" cy="21" r={r} fill="none" stroke="#FFF5E8" strokeWidth="6" />
      {parts.map((n, i) => {
        const pct = (n / sum) * 100
        const el = <circle key={i} cx="21" cy="21" r={r} fill="none" stroke={DONUT[i]} strokeWidth="6" strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset={-acc} />
        acc += pct
        return el
      })}
    </svg>
  )
}

const TOP: [string, number][] = [['claw-clip-multipack', 142], ['satin-scrunchie', 128], ['beaded-phone-strap', 97], ['bunny-notebook', 88], ['bunny-ear-headband', 71]]

const ACTIVITY: [string, string][] = [
  ['2m', 'New order LY-10436 from Nethmi Kumari (COD)'],
  ['1h', 'Amaya marked LY-10433 as Packed'],
  ['3h', 'Stock received: 120 × Kawaii Sticker Pack (PO-0219)'],
  ['5h', 'New review on Pastel Gel Pen Set awaiting approval'],
  ['1d', 'Coupon HELLOLOVE used 6 times today'],
]
