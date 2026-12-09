import { Hono } from 'hono'
import { z } from 'zod'
import { type AppEnv, requireUser } from '../lib/auth'
import { body, conflict, notFound, ok, parse } from '../lib/http'
import { mobile, name, objectId, optionalEmail } from '../lib/validate'
import { Order } from '../models/Order'
import { User } from '../models/User'
import { publicOrder } from '../services/orders'
import { DISTRICTS } from './orders'

/** Signed-in customer's profile, addresses and orders. */
export const account = new Hono<AppEnv>()
account.use('*', requireUser)

const ProfileSchema = z.object({ name, phone: mobile, email: optionalEmail })
const AddressSchema = z.object({
  label: z.string().trim().min(1).max(30).default('Home'),
  name: z.string().trim().max(80).optional(),
  phone: z.union([z.literal(''), mobile]).optional(),
  line: z.string().trim().min(5, 'Enter your house number and street.').max(200),
  city: z.string().trim().min(2, 'Enter your city or town.').max(60),
  district: z.enum(DISTRICTS, { message: 'Choose your district.' }),
  isDefault: z.boolean().optional(),
})

account.get('/profile', (c) => ok(c, { user: c.get('user')!.toJSON() }))

account.patch('/profile', async (c) => {
  const input = await body(c, ProfileSchema)
  const me = c.get('user')!
  const clash = await User.findOne({ _id: { $ne: me._id }, $or: [{ phone: input.phone }, ...(input.email ? [{ email: input.email }] : [])] }).lean()
  if (clash) {
    const fields: Record<string, string> = {}
    if (clash.phone === input.phone) fields.phone = 'Another account uses this mobile number.'
    if (input.email && clash.email === input.email) fields.email = 'Another account uses this email.'
    throw Object.assign(conflict('That mobile number or email belongs to another account.', 'IN_USE'), { fields })
  }
  me.name = input.name
  me.phone = input.phone
  me.set('email', input.email)
  await me.save()
  return ok(c, { user: me.toJSON() })
})

account.post('/addresses', async (c) => {
  const input = await body(c, AddressSchema)
  const me = c.get('user')!
  if (me.addresses.length >= 10) throw conflict('You can save up to 10 addresses. Remove one first.')
  const makeDefault = input.isDefault || me.addresses.length === 0
  if (makeDefault) me.addresses.forEach((a) => { a.isDefault = false })
  me.addresses.push({ ...input, phone: input.phone || undefined, isDefault: makeDefault })
  await me.save()
  return ok(c, { user: me.toJSON() }, 201)
})

account.put('/addresses/:id', async (c) => {
  const id = parse(objectId, c.req.param('id'))
  const input = await body(c, AddressSchema)
  const me = c.get('user')!
  const a = me.addresses.id(id)
  if (!a) throw notFound('Address not found.')
  if (input.isDefault) me.addresses.forEach((x) => { x.isDefault = false })
  a.set({ ...input, phone: input.phone || undefined, isDefault: input.isDefault ?? a.isDefault })
  await me.save()
  return ok(c, { user: me.toJSON() })
})

account.delete('/addresses/:id', async (c) => {
  const id = parse(objectId, c.req.param('id'))
  const me = c.get('user')!
  const a = me.addresses.id(id)
  if (!a) throw notFound('Address not found.')
  const wasDefault = a.isDefault
  a.deleteOne()
  if (wasDefault && me.addresses[0]) me.addresses[0].isDefault = true
  await me.save()
  return ok(c, { user: me.toJSON() })
})

account.get('/orders', async (c) => {
  const { page } = parse(z.object({ page: z.coerce.number().int().min(1).max(500).default(1) }), c.req.query())
  const limit = 20
  const me = c.get('user')!
  const [total, docs] = await Promise.all([
    Order.countDocuments({ user: me._id }),
    Order.find({ user: me._id }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
  ])
  return ok(c, { orders: await Promise.all(docs.map(publicOrder)), page, total, pages: Math.max(1, Math.ceil(total / limit)) })
})
