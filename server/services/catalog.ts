import type { Types } from 'mongoose'
import { Category } from '../models/Category'
import { Product } from '../models/Product'

/**
 * Public catalogue: only published products in active categories, and only the
 * fields a customer may see (never cost price or internal settings).
 */

type CategoryLean = { _id: Types.ObjectId; name: string; slug: string; tagline?: string; description?: string; image?: string; tint?: string; order?: number; seoTitle?: string; seoDescription?: string }
type VariantLean = { _id: Types.ObjectId; name: string; sku: string; stock: number; active?: boolean }
type ProductLean = {
  _id: Types.ObjectId; name: string; slug: string; sku: string; category: Types.ObjectId; type?: string
  shortDescription?: string; description?: string; images?: { url: string; alt?: string }[]
  price: number; originalPrice?: number | null; variants: VariantLean[]; featured?: boolean; isNewArrival?: boolean; bestSeller?: boolean
  badge?: string | null; lowStockThreshold?: number; rating?: { avg?: number; count?: number }; seoTitle?: string; seoDescription?: string; createdAt?: Date
}

export const PUBLIC_PRODUCT_FIELDS = 'name slug sku category type shortDescription description images price originalPrice variants featured isNewArrival bestSeller badge lowStockThreshold rating seoTitle seoDescription createdAt'

export function publicCategory(c: CategoryLean) {
  return {
    id: c.slug, name: c.name, tagline: c.tagline ?? '', description: c.description ?? '', image: c.image ?? '', tint: c.tint ?? 'bg-blush-soft', order: c.order ?? 0,
    seoTitle: c.seoTitle || `${c.name} · LIYONSA`, seoDescription: c.seoDescription || c.tagline || '',
  }
}

export function publicProduct(p: ProductLean, categorySlug: string) {
  const variants = p.variants.filter((v) => v.active !== false).map((v) => ({ id: String(v._id), name: v.name, sku: v.sku, stock: v.stock }))
  const stock = variants.reduce((t, v) => t + v.stock, 0)
  const original = p.originalPrice && p.originalPrice > p.price ? p.originalPrice : undefined
  return {
    id: p.slug,
    name: p.name,
    sku: p.sku,
    collection: categorySlug,
    type: p.type ?? 'Accessories',
    price: p.price,
    original,
    badge: p.badge ?? (original ? 'Sale' : p.bestSeller ? 'Best Seller' : p.isNewArrival ? 'New' : undefined),
    isNew: !!p.isNewArrival,
    bestSeller: !!p.bestSeller,
    featured: !!p.featured,
    image: p.images?.[0]?.url ?? '',
    gallery: (p.images ?? []).map((i) => i.url),
    imageAlt: p.images?.[0]?.alt || p.name,
    stock,
    lowStock: stock > 0 && stock <= (p.lowStockThreshold ?? 10),
    variants,
    /** Colour/option names, for screens that show variant chips. "Default" means no options. */
    colours: variants.length > 1 || (variants[0] && variants[0].name !== 'Default') ? variants.map((v) => v.name) : undefined,
    rating: Math.round((p.rating?.avg ?? 0) * 10) / 10,
    reviews: p.rating?.count ?? 0,
    blurb: p.shortDescription ?? '',
    description: p.description ?? '',
    seoTitle: p.seoTitle || `${p.name} · LIYONSA`,
    seoDescription: p.seoDescription || p.shortDescription || '',
  }
}
export type PublicProduct = ReturnType<typeof publicProduct>

/** Active categories in display order, and a map from their ids to slugs. */
export async function activeCategories() {
  const cats = (await Category.find({ active: true }).sort({ order: 1, name: 1 }).lean()) as unknown as CategoryLean[]
  return { cats, slugById: new Map(cats.map((c) => [String(c._id), c.slug])) }
}

/** Everything the storefront needs on first load: active categories and published products. */
export async function catalogSnapshot() {
  const { cats, slugById } = await activeCategories()
  const docs = (await Product.find({ status: 'published', category: { $in: cats.map((c) => c._id) } })
    .select(PUBLIC_PRODUCT_FIELDS).sort({ createdAt: 1, _id: 1 }).lean()) as unknown as ProductLean[]
  return {
    collections: cats.map(publicCategory),
    products: docs.map((p) => publicProduct(p, slugById.get(String(p.category))!)),
  }
}

export const SORTS = {
  featured: { featured: -1, bestSeller: -1, createdAt: -1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
  'price-asc': { price: 1, _id: 1 },
  'price-desc': { price: -1, _id: 1 },
  rating: { 'rating.avg': -1, 'rating.count': -1, _id: 1 },
} as const
export type SortKey = keyof typeof SORTS
