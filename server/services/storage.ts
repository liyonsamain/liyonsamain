import { randomBytes } from 'node:crypto'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { isProd } from '../env'
import { ApiError, badRequest } from '../lib/http'

/**
 * Product and banner image storage.
 *
 * Only a local-disk driver exists today (development). Vercel's filesystem isn't
 * persistent, so in production uploads are refused until a provider (e.g. Cloudinary,
 * Vercel Blob, S3) is chosen and added here behind the same two functions.
 */

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const UPLOAD_DIR = resolve(process.cwd(), 'uploads')
const PUBLIC_PREFIX = '/api/uploads/'

/** Detects the real image type from the file's first bytes (never trust the file name or browser). */
export function sniffImage(buf: Uint8Array): { ext: 'jpg' | 'png' | 'webp'; mime: string } | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' }
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) return { ext: 'png', mime: 'image/png' }
  if (buf.length >= 12 && String.fromCharCode(...buf.slice(0, 4)) === 'RIFF' && String.fromCharCode(...buf.slice(8, 12)) === 'WEBP') return { ext: 'webp', mime: 'image/webp' }
  return null
}

export const storageConfigured = () => !isProd() || process.env.STORAGE_DRIVER === 'local'

/** Validates and stores an image; returns its public URL. */
export async function saveImage(file: File): Promise<{ url: string; bytes: number; type: string }> {
  if (!storageConfigured()) throw new ApiError(503, 'STORAGE_NOT_CONFIGURED', 'Image uploads aren’t set up on this site yet. Ask your developer to connect an image storage provider.')
  if (file.size === 0) throw badRequest('That file is empty.')
  if (file.size > MAX_IMAGE_BYTES) throw badRequest(`Images must be ${MAX_IMAGE_BYTES / 1024 / 1024} MB or smaller.`)
  const buf = new Uint8Array(await file.arrayBuffer())
  const kind = sniffImage(buf)
  if (!kind) throw badRequest('Upload a JPG, PNG or WebP image.')
  const name = `${Date.now().toString(36)}-${randomBytes(8).toString('hex')}.${kind.ext}`
  await mkdir(UPLOAD_DIR, { recursive: true })
  await writeFile(join(UPLOAD_DIR, name), buf)
  return { url: PUBLIC_PREFIX + name, bytes: buf.length, type: kind.mime }
}

const SAFE_NAME = /^[a-z0-9]+-[a-f0-9]{16}\.(jpg|png|webp)$/

export async function readImage(name: string) {
  if (!SAFE_NAME.test(name)) return null
  try {
    const buf = await readFile(join(UPLOAD_DIR, name))
    return { buf, mime: sniffImage(buf)?.mime ?? 'application/octet-stream' }
  } catch { return null }
}

/** Deletes an uploaded image by its public URL (ignores URLs that aren't ours). */
export async function deleteImage(url: string) {
  if (!url.startsWith(PUBLIC_PREFIX)) return
  const name = url.slice(PUBLIC_PREFIX.length)
  if (SAFE_NAME.test(name)) await unlink(join(UPLOAD_DIR, name)).catch(() => undefined)
}
