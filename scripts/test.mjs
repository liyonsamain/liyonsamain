// Starts Vitest from a working directory with an upper-case drive letter.
// On Windows, starting from "d:\..." instead of "D:\..." makes Vitest load two copies of
// itself and every test file fails with "Vitest failed to find the runner".
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'

const cwd = process.platform === 'win32' ? process.cwd().replace(/^[a-z]:/, (d) => d.toUpperCase()) : process.cwd()
// The CLI file isn't in vitest's package "exports", so point at it directly.
const vitest = join(cwd, 'node_modules', 'vitest', 'vitest.mjs')
const { status } = spawnSync(process.execPath, [vitest, ...process.argv.slice(2)], { cwd, stdio: 'inherit' })
process.exit(status ?? 1)
