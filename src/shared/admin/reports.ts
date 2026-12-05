import { collections, products } from '../data/catalog'
import type { OrderStatus } from './data'
import { dailySales } from './data'

/**
 * Sample reporting ledger for the prototype.
 *
 * Reports end on the date of the newest sample order, so they line up with the
 * Orders list and the Dashboard (whose last 30 days are exactly `dailySales`).
 * Everything is generated from a fixed seed: the numbers are the same on every load.
 */
export const REPORT_END = new Date(2025, 5, 14)
export const HISTORY_DAYS = 180

/** Rs. per order paid to the courier, and spent on packaging (sample rates). */
export const COURIER_PER_ORDER = 350
export const PACKAGING_PER_ORDER = 45
export const GATEWAY_FEE = 0.029
/** Freight and import costs spread over product cost (matches typical landed cost in purchases). */
export const FREIGHT_UPLIFT = 0.1

export const landedUnitCost = (id: string) => {
  const p = products.find((x) => x.id === id)
  return p ? Math.round(p.price * 0.42 * (1 + FREIGHT_UPLIFT)) : 0
}

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type Day = {
  date: Date
  /** Net product sales after discounts, excluding cancelled and returned orders. */
  sales: number
  discounts: number
  orders: number
  cancelled: number
  returned: number
  cod: number
  online: number
  deliveryCharged: number
  byProduct: Record<string, number>
  statuses: Partial<Record<OrderStatus, number>>
}

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

export const ledger: Day[] = (() => {
  const r = rng(20250614)
  const weights = products.map((p) => p.reviews * (p.badge === 'Best Seller' ? 1.4 : 1))
  const out: Day[] = []
  for (let i = 0; i < HISTORY_DAYS; i++) {
    const age = HISTORY_DAYS - 1 - i
    const date = addDays(REPORT_END, -age)
    const recent = age < dailySales.length
    // Earlier months grow towards the level of the last 30 days, with weekend bumps.
    const trend = 9500 + (16500 * i) / HISTORY_DAYS
    const weekend = [0, 6].includes(date.getDay()) ? 1.18 : 1
    const sales = recent ? dailySales[dailySales.length - 1 - age] : Math.round(trend * weekend * (0.8 + r() * 0.4) / 10) * 10
    const orders = Math.max(2, Math.round(sales / (2150 + r() * 400)))
    const codShare = 0.58 + (r() - 0.5) * 0.16
    const cod = Math.round(sales * codShare)
    const shares = weights.map((w) => w * (0.6 + r() * 0.8))
    const total = shares.reduce((a, b) => a + b, 0)
    const byProduct: Record<string, number> = {}
    products.forEach((p, k) => { byProduct[p.id] = (sales * shares[k]) / total })

    const cancelled = r() < 0.22 ? 1 : 0
    const returned = age > 6 && r() < 0.12 ? 1 : 0
    const live = orders - returned
    const statuses: Partial<Record<OrderStatus, number>> = { Cancelled: cancelled, Returned: returned }
    if (age === 0) Object.assign(statuses, { Pending: Math.ceil(live / 2), Confirmed: Math.floor(live / 2) })
    else if (age <= 2) Object.assign(statuses, { Processing: Math.ceil(live / 2), Packed: Math.floor(live / 2) })
    else if (age <= 5) statuses.Dispatched = live
    else statuses.Delivered = live

    out.push({
      date, sales, orders: orders + cancelled, cancelled, returned, cod, online: sales - cod, byProduct, statuses,
      discounts: Math.round(sales * (0.025 + r() * 0.02)),
      deliveryCharged: Math.round(orders * 400 * 0.82),
    })
  }
  return out
})()

/* ------------------------------------------------------------------ */
/* Expenses                                                            */
/* ------------------------------------------------------------------ */

export const EXPENSE_CATEGORIES = ['Advertising', 'Staff wages','Software & website', 'Photography & props', 'Market stalls & events', 'Bank charges', 'Other'] as const
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]
export type Expense = { id: string; date: string; category: ExpenseCategory; amount: number; note: string }

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const reportIso = iso

/** Fixed costs recorded by hand. Courier, packaging and card fees are worked out from orders instead. */
export const expenses: Expense[] = (() => {
  const r = rng(77)
  const list: Expense[] = []
  const start = addDays(REPORT_END, -(HISTORY_DAYS - 1))
  for (let m = new Date(start.getFullYear(), start.getMonth(), 1); m <= REPORT_END; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
    const at = (day: number) => new Date(m.getFullYear(), m.getMonth(), day)
    const push = (d: Date, category: ExpenseCategory, amount: number, note: string) => {
      if (d >= start && d <= REPORT_END) list.push({ id: `e${list.length + 1}`, date: iso(d), category, amount, note })
    }
    push(at(1), 'Software & website', 4500, 'Website hosting & domain')
    push(at(5), 'Advertising', Math.round((24000 + r() * 18000) / 100) * 100, 'Instagram & TikTok ads')
    push(at(20), 'Advertising', Math.round((6000 + r() * 8000) / 100) * 100, 'Influencer gifting')
    push(at(25), 'Staff wages', 30000, 'Part-time packing help')
    push(at(28), 'Bank charges', Math.round(600 + r() * 400), 'Bank account & transfer fees')
    if (m.getMonth() % 2 === 0) push(at(12), 'Photography & props', Math.round((3000 + r() * 4000) / 100) * 100, 'Product photo props')
    if (m.getMonth() === 3) push(at(13), 'Market stalls & events', 8500, 'Avurudu pop-up stall')
  }
  return list.reverse()
})()

/* ------------------------------------------------------------------ */
/* Ranges & aggregation                                                */
/* ------------------------------------------------------------------ */

export const RANGES = [
  { id: '7d', label: 'Last 7 days', days: 7 },
  { id: '30d', label: 'Last 30 days', days: 30 },
  { id: '90d', label: 'Last 90 days', days: 90 },
  { id: '180d', label: 'Last 6 months', days: 180 },
] as const
export type RangeId = (typeof RANGES)[number]['id']

/** Days in the range, and the same-length period before it (empty when history doesn't reach). */
export function rangeDays(id: RangeId) {
  const n = RANGES.find((x) => x.id === id)!.days
  const days = ledger.slice(-n)
  const prev = ledger.length >= 2 * n ? ledger.slice(-2 * n, -n) : []
  return { days, prev }
}

export function summarise(days: Day[], exp: Expense[]) {
  const sum = (f: (d: Day) => number) => days.reduce((t, d) => t + f(d), 0)
  const sales = sum((d) => d.sales)
  const discounts = sum((d) => d.discounts)
  const delivery = sum((d) => d.deliveryCharged)
  const orders = sum((d) => d.orders)
  const completed = orders - sum((d) => d.cancelled + d.returned)
  const online = sum((d) => d.online)
  const cogs = Math.round(products.reduce((t, p) => t + (days.reduce((s, d) => s + d.byProduct[p.id], 0) / p.price) * landedUnitCost(p.id), 0))
  const from = days[0] ? iso(days[0].date) : ''
  const to = days.length ? iso(days[days.length - 1].date) : ''
  const fixed = exp.filter((e) => e.date >= from && e.date <= to)
  const courier = completed * COURIER_PER_ORDER
  const packaging = completed * PACKAGING_PER_ORDER
  const gateway = Math.round(online * GATEWAY_FEE)
  const byCategory: Record<string, number> = { 'Courier (from orders)': courier, 'Packaging (from orders)': packaging, 'Card payment fees': gateway }
  for (const e of fixed) byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount
  const opex = Object.values(byCategory).reduce((a, b) => a + b, 0)
  const revenue = sales + delivery
  /** Gross profit = total revenue (sales + delivery charged) − cost of goods sold. */
  const grossProfit = revenue - cogs
  const net = grossProfit - opex
  return { sales, gross: sales + discounts, discounts, delivery, revenue, orders, completed, aov: completed ? Math.round(sales / completed) : 0, cod: sales - online, online, cogs, grossProfit, opex, byCategory, net, fixed }
}

export type Bucket = 'day' | 'week' | 'month'

/** Groups days into chart columns. Weeks start on Monday. */
export function bucketize(days: Day[], by: Bucket, value: (d: Day) => number) {
  const groups: { key: string; label: string; detail: string; value: number }[] = []
  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-GB', o)
  for (const d of days) {
    let key: string, label: string, detail: string
    if (by === 'day') { key = iso(d.date); label = fmt(d.date, { day: 'numeric', month: 'short' }); detail = fmt(d.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) }
    else if (by === 'week') {
      const mon = addDays(d.date, -((d.date.getDay() + 6) % 7))
      key = iso(mon); label = fmt(mon, { day: 'numeric', month: 'short' }); detail = `Week of ${fmt(mon, { day: 'numeric', month: 'short', year: 'numeric' })}`
    } else { key = `${d.date.getFullYear()}-${d.date.getMonth()}`; label = fmt(d.date, { month: 'short' }); detail = fmt(d.date, { month: 'long', year: 'numeric' }) }
    const last = groups[groups.length - 1]
    if (last?.key === key) last.value += value(d)
    else groups.push({ key, label, detail, value: value(d) })
  }
  return groups
}

export function productSales(days: Day[]) {
  return products.map((p) => {
    const revenue = days.reduce((t, d) => t + d.byProduct[p.id], 0)
    const units = Math.round(revenue / p.price)
    const cost = units * landedUnitCost(p.id)
    return { product: p, units, revenue: Math.round(revenue), cost, profit: Math.round(revenue) - cost }
  })
}

export function categorySales(days: Day[]) {
  const rows = productSales(days)
  return collections.map((c) => {
    const mine = rows.filter((r) => r.product.collection === c.id)
    return { collection: c, revenue: mine.reduce((t, r) => t + r.revenue, 0), units: mine.reduce((t, r) => t + r.units, 0), profit: mine.reduce((t, r) => t + r.profit, 0) }
  })
}

export const pctChange = (now: number, before: number) => (before ? ((now - before) / before) * 100 : null)
