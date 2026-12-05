import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Development only. If a mongod binary has already been extracted into the project's
 * mongodb-memory-server cache, use it directly instead of letting mongodb-memory-server
 * (re)download its ~800 MB archive. Without it, mongodb-memory-server downloads as usual.
 */
export function useLocalMongod() {
  if (process.env.MONGOMS_SYSTEM_BINARY) return
  const exe = process.platform === 'win32' ? 'mongod.exe' : 'mongod'
  const candidate = resolve(process.cwd(), 'node_modules/.cache/mongodb-memory-server/bin-8.2.6', exe)
  if (existsSync(candidate)) process.env.MONGOMS_SYSTEM_BINARY = candidate
}
