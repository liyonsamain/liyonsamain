import mongoose, { Schema, type InferSchemaType } from 'mongoose'

/**
 * A shopper's bag and wishlist. Owned by a signed-in user, or by an anonymous
 * guest id (HTTP-only cookie). Guest carts expire 60 days after their last change.
 */
const CartItemSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  variant: { type: Schema.Types.ObjectId, required: true },
  qty: { type: Number, required: true, min: 1, max: 99 },
}, { _id: false })

const CartSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  guest: { type: String },
  items: { type: [CartItemSchema], default: [] },
  wishlist: { type: [{ type: Schema.Types.ObjectId, ref: 'Product' }], default: [] },
  coupon: { type: String, default: null },
  expiresAt: { type: Date },
}, { timestamps: true })

CartSchema.index({ user: 1 }, { unique: true, partialFilterExpression: { user: { $exists: true } } })
CartSchema.index({ guest: 1 }, { unique: true, partialFilterExpression: { guest: { $type: 'string' } } })
CartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export type CartT = InferSchemaType<typeof CartSchema>
export const Cart = (mongoose.models.Cart as mongoose.Model<CartT>) ?? mongoose.model('Cart', CartSchema)
