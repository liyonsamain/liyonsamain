import { MongoMemoryReplSet } from 'mongodb-memory-server'

/** Starts one in-memory replica set (so transactions work) for the whole test run. */
export default async function setup({ provide }: { provide: (key: 'mongoUri', value: string) => void }) {
  const rs = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } })
  provide('mongoUri', rs.getUri('liyonsa-test'))
  return async () => { await rs.stop() }
}

declare module 'vitest' {
  export interface ProvidedContext { mongoUri: string }
}
