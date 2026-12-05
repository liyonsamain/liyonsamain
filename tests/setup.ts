import mongoose from 'mongoose'
import { afterAll, beforeAll, inject } from 'vitest'

process.env.MONGODB_URI = inject('mongoUri')
process.env.JWT_SECRET = 'test-secret-that-is-definitely-longer-than-32-chars'
process.env.NODE_ENV = 'test'

beforeAll(async () => {
  const { connectDb } = await import('../server/db')
  await connectDb()
})

afterAll(async () => {
  await mongoose.connection.dropDatabase()
  const { disconnectDb } = await import('../server/db')
  await disconnectDb()
})
