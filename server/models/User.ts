import mongoose, { Schema, type InferSchemaType, type HydratedDocument } from 'mongoose'

const AddressSchema = new Schema({
  label: { type: String, trim: true, maxlength: 30, default: 'Home' },
  name: { type: String, trim: true, maxlength: 80 },
  phone: { type: String, trim: true, maxlength: 15 },
  line: { type: String, required: true, trim: true, maxlength: 200 },
  city: { type: String, required: true, trim: true, maxlength: 60 },
  district: { type: String, required: true, trim: true, maxlength: 40 },
  isDefault: { type: Boolean, default: false },
})

const UserSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  /** Lowercased. Optional for customers who register with a mobile number only. */
  email: { type: String, trim: true, lowercase: true, maxlength: 254 },
  /** Normalised 10-digit Sri Lankan mobile, e.g. 0771234567. */
  phone: { type: String, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer', index: true },
  status: { type: String, enum: ['active', 'disabled'], default: 'active' },
  addresses: { type: [AddressSchema], default: [] },
  /** Bumped on password change/reset so older sessions stop working. */
  tokenVersion: { type: Number, default: 0 },
  resetTokenHash: { type: String, select: false },
  resetExpires: { type: Date, select: false },
  lastLoginAt: Date,
}, { timestamps: true })

UserSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: 'string' } } })
UserSchema.index({ phone: 1 }, { unique: true, partialFilterExpression: { phone: { $type: 'string' } } })

UserSchema.set('toJSON', {
  versionKey: false,
  transform: (_doc, ret: Record<string, unknown>) => {
    ret.id = String(ret._id)
    delete ret._id
    delete ret.passwordHash
    delete ret.tokenVersion
    delete ret.resetTokenHash
    delete ret.resetExpires
    return ret
  },
})

export type UserDoc = HydratedDocument<InferSchemaType<typeof UserSchema>>
export const User = (mongoose.models.User as mongoose.Model<InferSchemaType<typeof UserSchema>>) ?? mongoose.model('User', UserSchema)
