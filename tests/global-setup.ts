import { useLocalMongod } from '../server/local-mongod'

/**
 * Test database for the whole run.
 * - TEST_MONGODB_URI set: uses that database (it is DROPPED after each test file,
 *   so point it at a dedicated test database, never production).
 * - Otherwise: starts an in-memory replica set (so transactions work).
 */
export default async function setup({ provide }: { provide: (key: 'mongoUri', value: string) => void }) {
  try { process.loadEnvFile?.('.env') } catch { /* no .env */ }
  const external = process.env.TEST_MONGODB_URI
  if (external) {
    const dbName = external.split('?')[0].split('/').slice(3).join('/')
    if (!/test/i.test(dbName)) {
      throw new Error('TEST_MONGODB_URI must name a database containing "test" (e.g. …/liyonsa-test), because tests delete its data.')
    }
    provide('mongoUri', external)
    return
  }
  useLocalMongod()
  const { MongoMemoryReplSet } = await import('mongodb-memory-server')
  const rs = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } })
  provide('mongoUri', rs.getUri('liyonsa-test'))
  return async () => { await rs.stop() }
}

declare module 'vitest' {
  export interface ProvidedContext { mongoUri: string }
}
