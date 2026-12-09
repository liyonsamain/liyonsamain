import { randomBytes } from 'node:crypto'
import type { Types } from 'mongoose'
import { collections, products as sampleProducts } from '../src/shared/data/catalog'
import { hashPassword } from './lib/auth'
import { Category } from './models/Category'
import { Coupon } from './models/Coupon'
import { InventoryMovement } from './models/InventoryMovement'
import { Product } from './models/Product'
import { User } from './models/User'

const SKU_PREFIX: Record<string, string> = { 'hair-candy': 'HC', 'study-bunny': 'SB', 'charm-world': 'CW', 'pretty-things': 'PT', 'daily-cutie': 'DC', 'giftie-corner': 'GC' }

/**
 * Loads the starter catalogue (the Magic Patterns sample products) into an EMPTY database,
 * and creates the first admin account if none exists. Never overwrites existing data.
 */
export async function seedDatabase(opts: { adminEmail?: string; adminPassword?: string; log?: (m: string) => void } = {}) {
  const log = opts.log ?? (() => {})
  const summary = { categories: 0, products: 0, coupons: 0, admin: null as null | { email: string; password?: string } }

  if ((await Category.estimatedDocumentCount()) === 0) {
    const cats = await Category.insertMany(collections.map((c, i) => ({
      name: c.name, slug: c.id, tagline: c.tagline, description: c.intro, image: c.image, tint: c.tint, order: i + 1, active: true,
    })))
    summary.categories = cats.length
    const bySlug = new Map(cats.map((c) => [c.slug, c._id]))

    if ((await Product.estimatedDocumentCount()) === 0) {
      const docs = await Product.insertMany(sampleProducts.map((p, i) => {
        const base = `${SKU_PREFIX[p.collection]}-${String(i + 101).padStart(4, '0')}`
        const colours = p.colours?.length ? p.colours : ['Default']
        const per = Math.floor(p.stock / colours.length)
        return {
          name: p.name, slug: p.id, sku: base, category: bySlug.get(p.collection), type: p.type,
          shortDescription: p.blurb, description: p.blurb,
          images: p.gallery.map((url) => ({ url, alt: p.name })),
          costPrice: Math.round(p.price * 0.42), price: p.price, originalPrice: p.original,
          variants: colours.map((name, k) => ({ name, sku: colours.length > 1 ? `${base}-${k + 1}` : base, stock: per + (k < p.stock % colours.length ? 1 : 0) })),
          status: 'published', featured: p.badge === 'Customer Favourite', isNewArrival: !!p.isNew, bestSeller: p.badge === 'Best Seller',
          badge: p.badge ?? null, rating: { avg: 0, count: 0 },
        }
      }))
      // Opening stock is recorded as an adjustment so the ledger matches the stock on hand.
      type SeededVariant = { _id: Types.ObjectId; sku: string; stock: number }
      await InventoryMovement.insertMany(docs.flatMap((d) => (d.variants as unknown as SeededVariant[]).filter((v) => v.stock > 0).map((v) => ({
        product: d._id, variant: v._id, sku: v.sku, type: 'adjustment', before: 0, change: v.stock, after: v.stock, reason: 'Opening stock', ref: { kind: 'manual', label: 'Opening stock' },
      }))))
      summary.products = docs.length
    }
  }

  if ((await Coupon.estimatedDocumentCount()) === 0) {
    const day = 86400_000
    await Coupon.insertMany([
      { code: 'CUTE10', type: 'percentage', value: 10, minOrder: 1500, maxDiscount: 1000, expiresAt: new Date(Date.now() + 45 * day), usageLimit: 300, perCustomerLimit: 1, note: 'Instagram bio code' },
      { code: 'HELLOLOVE', type: 'fixed', value: 300, minOrder: 2000, expiresAt: new Date(Date.now() + 12 * day), usageLimit: 100, perCustomerLimit: 1, note: 'Welcome code for newsletter subscribers' },
      { code: 'BESTIE200', type: 'fixed', value: 200, minOrder: 1500, expiresAt: new Date(Date.now() + 70 * day), usageLimit: 150, perCustomerLimit: 2 },
      { code: 'LAUNCH15', type: 'percentage', value: 15, minOrder: 2500, expiresAt: new Date(Date.now() - 20 * day), usageLimit: 200, used: 200, note: 'Store launch week' },
      { code: 'TIKTOK5', type: 'percentage', value: 5, active: false, perCustomerLimit: 0, note: 'Paused until the next TikTok campaign' },
    ])
    summary.coupons = 5
  }

  if (!(await User.exists({ role: 'admin' }))) {
    const email = (opts.adminEmail ?? 'admin@liyonsa.local').toLowerCase()
    const password = opts.adminPassword ?? `Ly-${randomBytes(6).toString('hex')}9`
    await User.create({ name: 'Store Admin', email, passwordHash: await hashPassword(password), role: 'admin' })
    summary.admin = { email, password: opts.adminPassword ? undefined : password }
  }

  log(`[liyonsa] Seed: ${summary.categories} categories, ${summary.products} products${summary.admin ? `, admin ${summary.admin.email}${summary.admin.password ? ` (password: ${summary.admin.password})` : ''}` : ''}.`)
  return summary
}
