import mongoose, { Schema, type InferSchemaType } from 'mongoose'

const SupplierSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  contact: { type: String, trim: true, maxlength: 80, default: '' },
  phone: { type: String, required: true, trim: true, maxlength: 30 },
  email: { type: String, trim: true, lowercase: true, maxlength: 254, default: '' },
  address: { type: String, trim: true, maxlength: 300, default: '' },
  notes: { type: String, trim: true, maxlength: 1000, default: '' },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
}, { timestamps: true })
SupplierSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } })

export type SupplierT = InferSchemaType<typeof SupplierSchema>
export const Supplier = (mongoose.models.Supplier as mongoose.Model<SupplierT>) ?? mongoose.model('Supplier', SupplierSchema)

const PurchaseItemSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  variant: { type: Schema.Types.ObjectId, required: true },
  sku: { type: String, required: true },
  name: { type: String, required: true },
  variantName: { type: String, default: '' },
  qty: { type: Number, required: true, min: 1 },
  unitCost: { type: Number, required: true, min: 0 },
}, { _id: false })

/**
 * Stock bought from a supplier. "Ordered" changes nothing; receiving it (once) adds the
 * stock with "purchase received" ledger entries. Cancelled purchases never touch stock.
 */
const PurchaseSchema = new Schema({
  number: { type: String, required: true, unique: true },
  supplier: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },
  date: { type: Date, required: true },
  ref: { type: String, trim: true, maxlength: 60 },
  items: { type: [PurchaseItemSchema], validate: { validator: (v: unknown[]) => v.length > 0, message: 'Add at least one product.' } },
  shipping: { type: Number, default: 0, min: 0 },
  other: { type: Number, default: 0, min: 0 },
  notes: { type: String, trim: true, maxlength: 1000, default: '' },
  status: { type: String, enum: ['Ordered', 'Received', 'Cancelled'], default: 'Ordered', index: true },
  receivedAt: Date,
  receivedBy: String,
}, { timestamps: true })
PurchaseSchema.index({ 'items.product': 1 })

export type PurchaseT = InferSchemaType<typeof PurchaseSchema>
export const Purchase = (mongoose.models.Purchase as mongoose.Model<PurchaseT>) ?? mongoose.model('Purchase', PurchaseSchema)

export const purchaseSubtotal = (p: { items: { qty: number; unitCost: number }[] }) => p.items.reduce((t, l) => t + l.qty * l.unitCost, 0)
export const purchaseTotal = (p: { items: { qty: number; unitCost: number }[]; shipping?: number | null; other?: number | null }) => purchaseSubtotal(p) + (p.shipping ?? 0) + (p.other ?? 0)
/** Unit cost including a share of shipping and other costs, split by line value. */
export const landedUnitCost = (p: { items: { qty: number; unitCost: number }[]; shipping?: number | null; other?: number | null }, line: { qty: number; unitCost: number }) => {
  const sub = purchaseSubtotal(p)
  if (!sub) return line.unitCost
  return Math.round(line.unitCost + ((line.qty * line.unitCost) / sub) * ((p.shipping ?? 0) + (p.other ?? 0)) / line.qty)
}

/** Internal notes about a customer (registered or guest), keyed by mobile number. */
const CustomerNoteSchema = new Schema({
  phone: { type: String, required: true, index: true },
  text: { type: String, required: true, trim: true, maxlength: 1000 },
  by: { type: String, required: true },
}, { timestamps: { createdAt: true, updatedAt: false } })
export const CustomerNote = (mongoose.models.CustomerNote as mongoose.Model<InferSchemaType<typeof CustomerNoteSchema>>) ?? mongoose.model('CustomerNote', CustomerNoteSchema)
