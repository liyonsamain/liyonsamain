import { collections, products, type Collection, type Product } from './catalog'

/**
 * Loads the live catalogue from the API and puts it in place of the Magic Patterns sample
 * data, so every screen that reads `products` / `collections` shows database content.
 * The Magic Patterns canvas (/pages/…) never calls this and keeps the sample data.
 */

type ApiCollection = { id: string; name: string; tagline: string; description: string; image: string; tint: string; seoTitle?: string; seoDescription?: string }
type ApiEnvelope<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } }

/** Sub-type chips shown on collection pages. Not stored in the database yet, so the launch collections keep their design copy. */
const SUB_TYPES = new Map(collections.map((c) => [c.id, c.types]))

export class CatalogError extends Error {}

export async function loadCatalog(signal?: AbortSignal): Promise<{ products: number; collections: number }> {
  let res: Response
  try {
    res = await fetch('/api/catalog', { headers: { accept: 'application/json' }, signal })
  } catch {
    throw new CatalogError('We couldn’t reach the shop. Check your internet connection and try again.')
  }
  const body = (await res.json().catch(() => null)) as ApiEnvelope<{ collections: ApiCollection[]; products: Product[] }> | null
  if (!res.ok || !body?.ok) throw new CatalogError(body && !body.ok ? body.error.message : `The shop didn’t load (error ${res.status}). Please try again.`)

  const cols: Collection[] = body.data.collections.map((c) => ({
    id: c.id, name: c.name, tagline: c.tagline, intro: c.description || c.tagline, image: c.image, tint: c.tint,
    types: SUB_TYPES.get(c.id) ?? [], seoTitle: c.seoTitle, seoDescription: c.seoDescription,
  }))
  collections.splice(0, collections.length, ...cols)
  products.splice(0, products.length, ...body.data.products)
  return { products: products.length, collections: collections.length }
}
