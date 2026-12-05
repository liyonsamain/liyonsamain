/**
 * Seeds a real database (MONGODB_URI) with the starter catalogue and first admin.
 * Safe to re-run: it only fills an empty database and never overwrites data.
 *   npm run seed
 */
import { connectDb, disconnectDb } from '../db'
import { seedDatabase } from '../seed'

process.loadEnvFile?.('.env')

if (!process.env.MONGODB_URI) {
  console.error('Set MONGODB_URI in .env first (see .env.example).')
  process.exit(1)
}

await connectDb()
const s = await seedDatabase({ adminEmail: process.env.ADMIN_EMAIL, adminPassword: process.env.ADMIN_PASSWORD, log: console.info })
if (s.admin?.password) console.info('Save this admin password now; it is not stored anywhere in plain text.')
await disconnectDb()
