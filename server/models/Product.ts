import mongoose, { Schema, type InferSchemaType } from 'mongoose'

/**
 * Every product has at least one variant ("Default" when it has no options).
 * Stock lives on the variant so colour-level stock and atomic decrements work the same way everywhere.
 */
const VariantSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 40 },
  sku: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
  stock: { type: Number, required: true, min: 0, default: 0, validate: { validator: Number.isInteger, message: 'Stock must be a whole number.' } },
  active: { type: Boolean, default: true },
})

const ImageSchema = new Schema({
  url: { type: String, required: true },
  alt: { type: String, trim: true, maxlength: 140, default: '' },
}, { _id: false })

const ProductSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
  sku: { type: String, required: true, trim: true, uppercase: true, unique: true, maxlength: 40 },
  category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
  type: { type: String, enum: ['Accessories', 'Stationery', 'Jewellery', 'Gifts', 'Everyday Essentials'], default: 'Accessories' },
  shortDescription: { type: String, trim: true, maxlength: 300, default: '' },
  description: { type: String, trim: true, maxlength: 5000, default: '' },
  images: { type: [ImageSchema], default: [] },
  /** All money in whole LKR. */
  costPrice: { type: Number, required: true, min: 0 },
  price: { type: Number, required: true, min: 0 },
  originalPrice: { type: Number, min: 0 },
  variants: {
    type: [VariantSchema],
    validate: { validator: (v: unknown[]) => v.length > 0, message: 'A product needs at least one variant.' },
  },
  status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft', index: true },
  featured: { type: Boolean, default: false },
  isNewArrival: { type: Boolean, default: false },
  bestSeller: { type: Boolean, default: false },
  badge: { type: String, enum: ['New', 'Best Seller', 'Trending', 'Customer Favourite', 'Sale', null], default: null },
  lowStockThreshold: { type: Number, min: 0, default: 10 },
  rating: { avg: { type: Number, default: 0 }, count: { type: Number, default: 0 } },
  seoTitle: { type: String, trim: true, maxlength: 70 },
  seoDescription: { type: String, trim: true, maxlength: 160 },
}, { timestamps: true })

ProductSchema.index({ 'variants.sku': 1 }, { unique: true })
ProductSchema.index({ status: 1, category: 1, price: 1 })
ProductSchema.index({ name: 'text', shortDescription: 'text', description: 'text' }, { weights: { name: 5, shortDescription: 2, description: 1 } })

ProductSchema.virtual('stock').get(function () {
  return (this.variants ?? []).filter((v) => v.active).reduce((t, v) => t + v.stock, 0)
})

ProductSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_d, r: Record<string, unknown>) => { r.id = String(r._id); delete r._id; return r },
})

export type ProductT = InferSchemaType<typeof ProductSchema>
export const Product = (mongoose.models.Product as mongoose.Model<ProductT>) ?? mongoose.model('Product', ProductSchema)
