import mongoose, { Schema, type InferSchemaType } from 'mongoose'

const CouponSchema = new Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true, match: /^[A-Z0-9]{3,20}$/ },
  type: { type: String, enum: ['percentage', 'fixed'], required: true },
  /** Percent (1–90) or whole LKR. */
  value: { type: Number, required: true, min: 1 },
  /** Minimum product subtotal in LKR (0 = none). */
  minOrder: { type: Number, default: 0, min: 0 },
  /** Cap for percentage discounts in LKR (0 = no cap). */
  maxDiscount: { type: Number, default: 0, min: 0 },
  startsAt: { type: Date },
  expiresAt: { type: Date },
  /** Total uses allowed (0 = unlimited). */
  usageLimit: { type: Number, default: 0, min: 0 },
  /** Uses per customer, matched by account or mobile number (0 = unlimited). */
  perCustomerLimit: { type: Number, default: 1, min: 0 },
  used: { type: Number, default: 0, min: 0 },
  active: { type: Boolean, default: true },
  note: { type: String, trim: true, maxlength: 200 },
}, { timestamps: true })

export type CouponT = InferSchemaType<typeof CouponSchema>
export const Coupon = (mongoose.models.Coupon as mongoose.Model<CouponT>) ?? mongoose.model('Coupon', CouponSchema)
