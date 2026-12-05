import mongoose, { Schema, type InferSchemaType } from 'mongoose'

/** Fixed-window counters shared by every serverless instance. Expired windows are removed by a TTL index. */
const RateLimitSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
})

export const RateLimit = (mongoose.models.RateLimit as mongoose.Model<InferSchemaType<typeof RateLimitSchema>>) ?? mongoose.model('RateLimit', RateLimitSchema)
