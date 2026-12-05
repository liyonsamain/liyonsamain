import mongoose from 'mongoose'
import { isProd } from './env'
import { useLocalMongod } from './local-mongod'

type Memory = { getUri(db?: string): string; stop(): Promise<unknown> }

// Kept on globalThis so the dev server's hot reload of server code reuses the same connection and in-memory database.
const g = globalThis as typeof globalThis & { __lyDb?: { connecting: Promise<typeof mongoose> | null; memory: Memory | null } }
const state = (g.__lyDb ??= { connecting: null, memory: null })

/**
 * Connects once per process (serverless functions reuse warm instances).
 * Without MONGODB_URI outside production, starts an in-memory single-node
 * replica set so `npm run dev` works with no setup. Its data is lost on restart.
 */
export function connectDb(): Promise<typeof mongoose> {
  if (state.connecting) return state.connecting
  state.connecting = (async () => {
    let uri = process.env.MONGODB_URI
    if (!uri) {
      if (isProd()) throw new Error('MONGODB_URI is not set.')
      useLocalMongod()
      const pkg = 'mongodb-memory-server'
      const { MongoMemoryReplSet } = await import(/* @vite-ignore */ pkg)
      state.memory = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } })
      uri = state.memory!.getUri('liyonsa')
      process.env.LIYONSA_MEMORY_DB = '1'
      console.warn('[liyonsa] MONGODB_URI not set: using a temporary in-memory database (data resets on restart).')
    }
    mongoose.set('strictQuery', true)
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 })
    await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
    return mongoose
  })()
  state.connecting.catch(() => { state.connecting = null })
  return state.connecting
}

export async function disconnectDb() {
  await mongoose.disconnect()
  await state.memory?.stop()
  state.memory = null
  state.connecting = null
}

let txSupport: boolean | undefined

/** Transactions need a replica set or sharded cluster (Atlas always is; a standalone mongod isn't). */
export async function supportsTransactions(): Promise<boolean> {
  if (txSupport !== undefined) return txSupport
  const db = (await connectDb()).connection.db
  const hello = await db!.admin().command({ hello: 1 })
  txSupport = Boolean(hello.setName || hello.msg === 'isdbgrid')
  return txSupport
}

/**
 * Runs `fn` in a transaction when the deployment supports it. Without
 * transaction support, `fn` runs with no session; callers must keep each
 * write atomic on its own (conditional updates) so partial failure is safe.
 */
export async function withTransaction<T>(fn: (session: mongoose.ClientSession | undefined) => Promise<T>): Promise<T> {
  if (!(await supportsTransactions())) return fn(undefined)
  const session = await mongoose.startSession()
  try {
    let result!: T
    await session.withTransaction(async () => { result = await fn(session) })
    return result
  } finally {
    await session.endSession()
  }
}
