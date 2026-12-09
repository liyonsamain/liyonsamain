import mongoose, { Schema, type InferSchemaType } from 'mongoose'

/** Single store-settings document (_id "store"). Admins edit it in Settings; defaults apply until then. */
const SettingsSchema = new Schema({
  _id: { type: String, default: 'store' },
  delivery: {
    fee: { type: Number, default: 400, min: 0 },
    /** Free delivery when the product subtotal reaches this (0 = never). */
    freeOver: { type: Number, default: 5000, min: 0 },
    courierCost: { type: Number, default: 350, min: 0 },
    estimate: { type: String, default: '' },
  },
  payments: {
    cod: { type: Boolean, default: true },
    /** Largest order total allowed for cash on delivery (0 = no limit). */
    codMax: { type: Number, default: 15000, min: 0 },
    /** Stays off until a payment gateway is integrated. */
    online: { type: Boolean, default: false },
  },
  orders: {
    guestCheckout: { type: Boolean, default: true },
    /** Customers may cancel within this many hours, before packing (0 = contact the store). */
    cancelWindowHours: { type: Number, default: 12, min: 0, max: 72 },
  },
  inventory: { lowStock: { type: Number, default: 10, min: 1 } },
}, { timestamps: true })

export type SettingsT = InferSchemaType<typeof SettingsSchema>
export const Settings = (mongoose.models.Settings as mongoose.Model<SettingsT>) ?? mongoose.model('Settings', SettingsSchema)

export type StoreSettings = {
  delivery: { fee: number; freeOver: number; courierCost: number; estimate: string }
  payments: { cod: boolean; codMax: number; online: boolean }
  orders: { guestCheckout: boolean; cancelWindowHours: number }
  inventory: { lowStock: number }
}

export const DEFAULT_SETTINGS: StoreSettings = {
  delivery: { fee: 400, freeOver: 5000, courierCost: 350, estimate: '' },
  payments: { cod: true, codMax: 15000, online: false },
  orders: { guestCheckout: true, cancelWindowHours: 12 },
  inventory: { lowStock: 10 },
}

/** Current settings with defaults filled in, creating the document on first use. */
export async function getSettings(): Promise<StoreSettings> {
  const doc = (await Settings.findOneAndUpdate({ _id: 'store' }, { $setOnInsert: { _id: 'store' } }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }).lean()) as Partial<StoreSettings> | null
  return {
    delivery: { ...DEFAULT_SETTINGS.delivery, ...doc?.delivery },
    payments: { ...DEFAULT_SETTINGS.payments, ...doc?.payments },
    orders: { ...DEFAULT_SETTINGS.orders, ...doc?.orders },
    inventory: { ...DEFAULT_SETTINGS.inventory, ...doc?.inventory },
  }
}
