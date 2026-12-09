import { Hono } from 'hono'
import type { Types } from 'mongoose'
import { z } from 'zod'
import type { AppEnv } from '../../lib/auth'
import { body, notFound, ok, parse } from '../../lib/http'
import { objectId } from '../../lib/validate'
import { ActivityLog } from '../../models/ActivityLog'
import { Order, type OrderRecord } from '../../models/Order'
import { Product } from '../../models/Product'
import { CustomerNote } from '../../models/Purchase'
import { getSettings } from '../../models/Settings'
import { User } from '../../models/User'

export const adminPeople = new Hono<AppEnv>()

const COUNTED = { $nin: ['Cancelled', 'Returned'] }
const fmt = (d?: Date | null) => (d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '')

/* ------------------------------------------------------------------ */
/* Customers                                                           */
/* ------------------------------------------------------------------ */

type Agg = { _id: string; name: string; email?: string; city: string; orders: number; spent: number; paidOrders: number; last: Date; first: Date; user?: Types.ObjectId }

/**
 * Customers are everyone who has an account or has ordered, matched by mobile number
 * (guest orders and the account with the same number are the same person).
 */
async function customerRows() {
  const [agg, users] = await Promise.all([
    Order.aggregate<Agg>([
      { $sort: { createdAt: 1 } },
      { $group: {
        _id: '$customer.phone', name: { $last: '$customer.name' }, email: { $last: '$customer.email' }, city: { $last: '$address.city' },
        orders: { $sum: 1 }, last: { $max: '$createdAt' }, first: { $min: '$createdAt' }, user: { $max: '$user' },
        spent: { $sum: { $cond: [{ $in: ['$status', ['Cancelled', 'Returned']] }, 0, '$total'] } },
        paidOrders: { $sum: { $cond: [{ $in: ['$status', ['Cancelled', 'Returned']] }, 0, 1] } },
      } },
    ]),
    User.find({ role: 'customer' }).lean(),
  ])
  const byPhone = new Map(agg.map((a) => [a._id, a]))
  const rows = users.map((u) => {
    const a = u.phone ? byPhone.get(u.phone) : undefined
    if (u.phone) byPhone.delete(u.phone)
    return {
      id: String(u._id), registered: true, name: u.name, phone: u.phone ?? '', email: u.email ?? a?.email ?? '', city: a?.city ?? u.addresses[0]?.city ?? '',
      joined: fmt(u.createdAt), orders: a?.orders ?? 0, spent: a?.spent ?? 0, paidOrders: a?.paidOrders ?? 0, last: a ? fmt(a.last) : '—', lastAt: a?.last ?? null,
      status: u.status as string,
    }
  })
  for (const a of byPhone.values()) {
    rows.push({ id: `g-${a._id}`, registered: false, name: a.name, phone: a._id, email: a.email ?? '', city: a.city, joined: fmt(a.first), orders: a.orders, spent: a.spent, paidOrders: a.paidOrders, last: fmt(a.last), lastAt: a.last, status: 'guest' as string })
  }
  return rows
}

adminPeople.get('/customers', async (c) => ok(c, { customers: await customerRows() }))

adminPeople.get('/customers/:id', async (c) => {
  const id = parse(z.string().regex(/^([a-f\d]{24}|g-0\d{9})$/, 'Unknown customer.'), c.req.param('id'))
  const user = id.startsWith('g-') ? null : await User.findOne({ _id: id, role: 'customer' }).lean()
  const phone = id.startsWith('g-') ? id.slice(2) : user?.phone
  if (!user && !phone) throw notFound('Customer not found.')
  const or: Record<string, unknown>[] = []
  if (user) or.push({ user: user._id })
  if (phone) or.push({ 'customer.phone': phone })
  const [orders, notes] = await Promise.all([
    Order.find({ $or: or }).sort({ createdAt: -1 }).lean<OrderRecord[]>(),
    phone ? CustomerNote.find({ phone }).sort({ createdAt: -1 }).lean() : Promise.resolve([]),
  ])
  if (!user && !orders.length) throw notFound('Customer not found.')
  const counted = orders.filter((o) => !['Cancelled', 'Returned'].includes(o.status))
  const spent = counted.reduce((t, o) => t + o.total, 0)
  return ok(c, {
    customer: {
      id, registered: !!user, name: user?.name ?? orders[0].customer.name, phone: phone ?? '', email: user?.email ?? orders[0]?.customer.email ?? '',
      city: orders[0]?.address.city ?? user?.addresses[0]?.city ?? '', joined: fmt(user?.createdAt ?? orders[orders.length - 1]?.createdAt),
      addresses: user?.addresses.map((a) => ({ id: String(a._id), label: a.label, line: a.line, city: a.city, district: a.district, phone: a.phone ?? phone ?? '', isDefault: a.isDefault })) ?? (orders[0] ? [{ id: 'last', label: 'Last delivery', line: orders[0].address.line, city: orders[0].address.city, district: orders[0].address.district, phone: phone ?? '', isDefault: true }] : []),
      stats: { orders: orders.length, spent, paidOrders: counted.length, avg: counted.length ? Math.round(spent / counted.length) : 0, last: orders[0] ? fmt(orders[0].createdAt) : '—' },
      orders: orders.map((o) => ({ id: o.number, date: fmt(o.createdAt), items: o.items.reduce((t, i) => t + i.qty, 0), total: o.total, method: o.payment.method === 'cod' ? 'COD' : 'Online', pay: o.payment.status, status: o.status })),
      notes: notes.map((n) => ({ id: String(n._id), text: n.text, by: n.by, date: fmt(n.createdAt) })),
    },
  })
})

adminPeople.post('/customers/:phone/notes', async (c) => {
  const phone = parse(z.string().regex(/^0\d{9}$/), c.req.param('phone'))
  const { text } = await body(c, z.object({ text: z.string().trim().min(1, 'Write a note.').max(1000) }))
  const n = await CustomerNote.create({ phone, text, by: c.get('user')!.name })
  return ok(c, { note: { id: String(n._id), text: n.text, by: n.by, date: fmt(n.createdAt) } }, 201)
})

adminPeople.delete('/customers/notes/:id', async (c) => {
  const n = await CustomerNote.findByIdAndDelete(parse(objectId, c.req.param('id')))
  if (!n) throw notFound('Note not found.')
  return ok(c, { deleted: true })
})

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

adminPeople.get('/dashboard', async (c) => {
  const { range } = parse(z.object({ range: z.enum(['7d', '30d', '90d']).default('30d') }), c.req.query())
  const days = { '7d': 7, '30d': 30, '90d': 90 }[range]
  const end = new Date()
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - days + 1)
  const settings = await getSettings()

  const [salesByDay, statusCounts, top, recent, products, customers, activity, pending, ordersInRange] = await Promise.all([
    Order.aggregate<{ _id: string; sales: number; orders: number }>([
      { $match: { createdAt: { $gte: start }, status: COUNTED } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Colombo' } }, sales: { $sum: '$total' }, orders: { $sum: 1 } } },
    ]),
    Order.aggregate<{ _id: string; n: number }>([{ $match: { createdAt: { $gte: start } } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
    Order.aggregate<{ _id: string; name: string; image: string; units: number; revenue: number }>([
      { $match: { createdAt: { $gte: start }, status: COUNTED } }, { $unwind: '$items' },
      { $group: { _id: '$items.slug', name: { $last: '$items.name' }, image: { $last: '$items.image' }, units: { $sum: '$items.qty' }, revenue: { $sum: '$items.lineTotal' } } },
      { $sort: { units: -1 } }, { $limit: 5 },
    ]),
    Order.find().sort({ createdAt: -1 }).limit(6).lean<OrderRecord[]>(),
    Product.find({ status: { $ne: 'archived' } }).select('slug name images variants lowStockThreshold status').lean(),
    User.countDocuments({ role: 'customer' }),
    ActivityLog.find().sort({ createdAt: -1 }).limit(8).lean(),
    Order.countDocuments({ status: 'Pending' }),
    Order.countDocuments({ createdAt: { $gte: start } }),
  ])
  const guestPhones = await Order.distinct('customer.phone', { user: { $exists: false } })

  const byDay = new Map(salesByDay.map((d) => [d._id, d]))
  const series = Array.from({ length: days }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    const key = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' })
    const row = byDay.get(key)
    return { date: key, label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), sales: row?.sales ?? 0, orders: row?.orders ?? 0 }
  })
  const stockOf = (p: (typeof products)[number]) => (p.variants as { stock: number; active?: boolean }[]).filter((v) => v.active !== false).reduce((t, v) => t + v.stock, 0)
  const lowStock = products
    .filter((p) => p.status === 'published' && stockOf(p) <= (p.lowStockThreshold ?? settings.inventory.lowStock))
    .map((p) => ({ id: p.slug, name: p.name, image: p.images?.[0]?.url ?? '', stock: stockOf(p) }))
    .sort((a, b) => a.stock - b.stock)

  return ok(c, {
    range,
    totals: {
      sales: series.reduce((t, d) => t + d.sales, 0), orders: ordersInRange, pending,
      products: products.length, lowStock: lowStock.length, customers: customers + guestPhones.length,
    },
    series,
    statusCounts: Object.fromEntries(statusCounts.map((s) => [s._id, s.n])),
    topProducts: top.map((t) => ({ id: t._id, name: t.name, image: t.image, units: t.units, revenue: t.revenue })),
    recentOrders: recent.map((o) => ({ id: o.number, customer: o.customer.name, total: o.total, pay: o.payment.status, status: o.status, date: o.createdAt })),
    lowStock: lowStock.slice(0, 8),
    activity: activity.map((a) => ({ text: a.text, by: a.by, at: a.createdAt, kind: a.kind })),
  })
})
