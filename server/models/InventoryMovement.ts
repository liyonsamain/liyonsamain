import mongoose, { Schema, type InferSchemaType } from 'mongoose'

export const MOVEMENT_TYPES = ['purchase_received', 'sale', 'return', 'damaged', 'adjustment', 'cancellation_restock'] as const

/** Append-only stock ledger. Every stock change writes one of these. */
const InventoryMovementSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  variant: { type: Schema.Types.ObjectId, required: true },
  sku: { type: String, required: true },
  type: { type: String, enum: MOVEMENT_TYPES, required: true, index: true },
  before: { type: Number, required: true, min: 0 },
  change: { type: Number, required: true },
  after: { type: Number, required: true, min: 0 },
  reason: { type: String, trim: true, maxlength: 300, default: '' },
  /** What caused it: an order, purchase, or manual adjustment. */
  ref: {
    kind: { type: String, enum: ['order', 'purchase', 'manual'], required: true },
    id: { type: Schema.Types.ObjectId },
    label: { type: String, trim: true, maxlength: 60 },
  },
  user: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: { createdAt: true, updatedAt: false } })

InventoryMovementSchema.index({ createdAt: -1 })
InventoryMovementSchema.index({ 'ref.kind': 1, 'ref.id': 1 })

export type InventoryMovementT = InferSchemaType<typeof InventoryMovementSchema>
export const InventoryMovement = (mongoose.models.InventoryMovement as mongoose.Model<InventoryMovementT>) ?? mongoose.model('InventoryMovement', InventoryMovementSchema)
