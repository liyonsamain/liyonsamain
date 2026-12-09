import mongoose, { Schema, type InferSchemaType } from 'mongoose'

/** Short audit trail of who did what, shown as "Recent activity" on the dashboard. */
const ActivityLogSchema = new Schema({
  text: { type: String, required: true, maxlength: 300 },
  kind: { type: String, enum: ['order', 'product', 'category', 'stock', 'purchase', 'supplier', 'customer', 'settings'], required: true },
  ref: { type: String, maxlength: 80 },
  by: { type: String, default: 'system' },
}, { timestamps: { createdAt: true, updatedAt: false } })

ActivityLogSchema.index({ createdAt: -1 })
// Keep a year of history.
ActivityLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 365 * 86400, name: 'ttl_createdAt' })

export const ActivityLog = (mongoose.models.ActivityLog as mongoose.Model<InferSchemaType<typeof ActivityLogSchema>>) ?? mongoose.model('ActivityLog', ActivityLogSchema)

export async function logActivity(kind: InferSchemaType<typeof ActivityLogSchema>['kind'], text: string, by = 'system', ref?: string, session?: mongoose.ClientSession) {
  await ActivityLog.create([{ kind, text, by, ref }], { session })
}
