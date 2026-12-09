import mongoose, { Schema, type InferSchemaType } from 'mongoose'

export const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Packed', 'Dispatched', 'Delivered', 'Cancelled', 'Returned'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]
export const PAYMENT_STATUSES = ['Pending', 'Paid', 'Failed', 'Refunded', 'Partially Refunded'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

/** A snapshot of the product as sold: later price or name changes never alter past orders. */
const OrderItemSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  variant: { type: Schema.Types.ObjectId, required: true },
  slug: { type: String, required: true },
  sku: { type: String, required: true },
  name: { type: String, required: true },
  variantName: { type: String, default: '' },
  image: { type: String, default: '' },
  unitPrice: { type: Number, required: true, min: 0 },
  unitCost: { type: Number, required: true, min: 0 },
  qty: { type: Number, required: true, min: 1 },
  lineTotal: { type: Number, required: true, min: 0 },
}, { _id: false })

const OrderSchema = new Schema({
  number: { type: String, required: true, unique: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  customer: {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, index: true },
    email: { type: String, trim: true, lowercase: true },
  },
  address: {
    line: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    notes: { type: String, trim: true, default: '' },
  },
  items: { type: [OrderItemSchema], validate: { validator: (v: unknown[]) => v.length > 0, message: 'An order needs at least one item.' } },
  subtotal: { type: Number, required: true, min: 0 },
  discount: { type: Number, required: true, min: 0, default: 0 },
  coupon: { code: String, type: { type: String, enum: ['percentage', 'fixed'] }, value: Number },
  deliveryFee: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 0 },
  payment: {
    method: { type: String, enum: ['cod', 'online'], required: true },
    status: { type: String, enum: PAYMENT_STATUSES, default: 'Pending' },
  },
  status: { type: String, enum: ORDER_STATUSES, default: 'Pending', index: true },
  statusHistory: {
    type: [{ status: { type: String, enum: ORDER_STATUSES }, at: { type: Date, default: Date.now }, by: { type: String, default: 'customer' }, note: String, _id: false }],
    default: [],
  },
  tracking: { courier: String, number: String },
  internalNotes: { type: [{ text: String, by: String, at: { type: Date, default: Date.now }, _id: false }], default: [] },
  /** Set once stock has been put back (cancel/return), so it can never be restored twice. */
  stockRestored: { type: Boolean, default: false },
  /** Client-supplied key: retrying the same checkout returns the same order instead of a duplicate. */
  idempotencyKey: { type: String },
  /** Hash of the token that lets a guest view and cancel their own order. */
  accessTokenHash: { type: String, select: false },
}, { timestamps: true })

OrderSchema.index({ idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } })
OrderSchema.index({ createdAt: -1 })
OrderSchema.index({ 'coupon.code': 1, status: 1 })

export type OrderT = InferSchemaType<typeof OrderSchema>

/** A stored order as read with `.lean<OrderRecord>()`: required sub-documents typed as present. */
export type OrderRecord = Omit<OrderT, 'customer' | 'address' | 'payment' | 'items' | 'statusHistory' | 'internalNotes'> & {
  _id: import('mongoose').Types.ObjectId
  createdAt: Date
  updatedAt: Date
  customer: { name: string; phone: string; email?: string | null }
  address: { line: string; city: string; district: string; notes?: string | null }
  payment: { method: 'cod' | 'online'; status: PaymentStatus }
  items: { product: import('mongoose').Types.ObjectId; variant: import('mongoose').Types.ObjectId; slug: string; sku: string; name: string; variantName?: string | null; image?: string | null; unitPrice: number; unitCost: number; qty: number; lineTotal: number }[]
  statusHistory: { status: OrderStatus; at: Date; by: string; note?: string | null }[]
  internalNotes: { text: string; by: string; at: Date }[]
}
export const Order = (mongoose.models.Order as mongoose.Model<OrderT>) ?? mongoose.model('Order', OrderSchema)

/** Sequential order numbers (LY-10001, LY-10002, …). */
const CounterSchema = new Schema({ _id: { type: String, required: true }, seq: { type: Number, default: 0 } })
export const Counter = (mongoose.models.Counter as mongoose.Model<InferSchemaType<typeof CounterSchema>>) ?? mongoose.model('Counter', CounterSchema)
