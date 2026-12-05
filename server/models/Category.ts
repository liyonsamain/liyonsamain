import mongoose, { Schema, type InferSchemaType } from 'mongoose'

const CategorySchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
  tagline: { type: String, trim: true, maxlength: 120, default: '' },
  description: { type: String, trim: true, maxlength: 600, default: '' },
  image: { type: String, default: '' },
  /** Tailwind background class used by the storefront collection cards. */
  tint: { type: String, default: 'bg-blush-soft' },
  order: { type: Number, default: 0, index: true },
  active: { type: Boolean, default: true },
  seoTitle: { type: String, trim: true, maxlength: 70 },
  seoDescription: { type: String, trim: true, maxlength: 160 },
}, { timestamps: true })

CategorySchema.set('toJSON', { versionKey: false, transform: (_d, r: Record<string, unknown>) => { r.id = String(r._id); delete r._id; return r } })

export type CategoryT = InferSchemaType<typeof CategorySchema>
export const Category = (mongoose.models.Category as mongoose.Model<CategoryT>) ?? mongoose.model('Category', CategorySchema)
