import { describe, expect, it } from 'vitest'
import { products as sample } from '../src/shared/data/catalog'
import { seedDatabase } from '../server/seed'
import { Category } from '../server/models/Category'
import { InventoryMovement } from '../server/models/InventoryMovement'
import { Product } from '../server/models/Product'
import { User } from '../server/models/User'

describe('seed', () => {
  it('loads the starter catalogue into an empty database with a matching stock ledger', async () => {
    const s = await seedDatabase({ adminEmail: 'Admin@Liyonsa.test', adminPassword: 'Admin2025pass' })
    expect(s).toMatchObject({ categories: 6, products: sample.length, admin: { email: 'admin@liyonsa.test' } })

    for (const p of sample) {
      const doc = await Product.findOne({ slug: p.id }).lean()
      const stock = doc!.variants.reduce((t, v) => t + v.stock, 0)
      expect(stock, p.id).toBe(p.stock)
      const ledger = await InventoryMovement.aggregate([{ $match: { product: doc!._id } }, { $group: { _id: null, n: { $sum: '$change' } } }])
      expect(ledger[0]?.n ?? 0, `${p.id} ledger`).toBe(p.stock)
    }
    expect(await User.countDocuments({ role: 'admin' })).toBe(1)
  })

  it('never overwrites existing data when run again', async () => {
    await Product.updateOne({ slug: 'satin-scrunchie' }, { price: 999 })
    const again = await seedDatabase()
    expect(again).toMatchObject({ categories: 0, products: 0, admin: null })
    expect((await Product.findOne({ slug: 'satin-scrunchie' }).lean())!.price).toBe(999)
    expect(await Category.countDocuments()).toBe(6)
  })

  it('enforces unique SKUs across products and variants', async () => {
    const p = await Product.findOne({ slug: 'satin-scrunchie' }).lean()
    await expect(Product.create({ ...p, _id: undefined, slug: 'copy', sku: 'NEW-1' })).rejects.toMatchObject({ code: 11000 })
  })

  it('refuses negative stock', async () => {
    const p = await Product.findOne({ slug: 'satin-scrunchie' })
    p!.variants[0].stock = -1
    await expect(p!.save()).rejects.toThrow(/stock/i)
  })
})
