import { collections, IMG, products } from '../data/catalog'

export type StockMoveType = 'Received' | 'Sold' | 'Damaged' | 'Returned' | 'Adjustment'
export const STOCK_MOVE_TYPES: StockMoveType[] = ['Received', 'Sold', 'Damaged', 'Returned', 'Adjustment']

export type StockMove = {
  id: string
  date: string
  product: string
  type: StockMoveType
  /** Signed: positive adds stock, negative removes it. */
  qty: number
  ref: string
  by: string
  note?: string
}

/** Default low-stock threshold (units). Products at or below it are flagged. */
export const LOW_STOCK_THRESHOLD = 10

export const stockStatus = (qty: number, threshold = LOW_STOCK_THRESHOLD) =>
  qty <= 0 ? 'Out of stock' : qty <= threshold ? 'Low stock' : 'In stock'

export const stockMoves: StockMove[] = [
  { id: 'm7', date: '14 Jun 2025', product: 'claw-clip-multipack', type: 'Sold', qty: -1, ref: 'LY-10436', by: 'System' },
  { id: 'm6', date: '13 Jun 2025', product: 'bunny-bag-charm', type: 'Sold', qty: -1, ref: 'LY-10433', by: 'System' },
  { id: 'm5', date: '12 Jun 2025', product: 'kawaii-sticker-pack', type: 'Received', qty: 120, ref: 'PO-0219', by: 'Amaya' },
  { id: 'm4', date: '11 Jun 2025', product: 'heart-necklace', type: 'Damaged', qty: -2, ref: 'Damaged in storage', by: 'Amaya', note: 'Clasp broken' },
  { id: 'm3', date: '10 Jun 2025', product: 'pearl-ring-set', type: 'Returned', qty: 1, ref: 'LY-10425', by: 'Amaya' },
  { id: 'm2', date: '09 Jun 2025', product: 'mini-travel-pouch', type: 'Adjustment', qty: -3, ref: 'Stock count', by: 'Amaya' },
  { id: 'm1', date: '05 Jun 2025', product: 'claw-clip-multipack', type: 'Received', qty: 40, ref: 'PO-0218', by: 'Amaya' },
]

type Totals = { received: number; sold: number; damaged: number; returned: number }

/**
 * Sample totals from before the movement log starts, chosen so that
 * received − sold − damaged + returned + (logged moves) equals the catalog stock.
 */
export const stockOpening: Record<string, Totals> = Object.fromEntries(
  products.map((p, i) => {
    const logged = stockMoves.filter((m) => m.product === p.id).reduce((s, m) => s + m.qty, 0)
    const sold = p.reviews
    const damaged = i % 6 === 0 ? 1 : 0
    const returned = i % 7 === 0 ? 1 : 0
    return [p.id, { received: p.stock - logged + sold + damaged - returned, sold, damaged, returned }]
  }),
)

/** Per-product totals by movement type: the opening sample plus every logged move. */
export function stockTotals(productId: string, moves: StockMove[]) {
  const t = { ...(stockOpening[productId] ?? { received: 0, sold: 0, damaged: 0, returned: 0 }), adjusted: 0 }
  for (const m of moves) {
    if (m.product !== productId) continue
    if (m.type === 'Received') t.received += m.qty
    else if (m.type === 'Sold') t.sold -= m.qty
    else if (m.type === 'Damaged') t.damaged -= m.qty
    else if (m.type === 'Returned') t.returned += m.qty
    else t.adjusted += m.qty
  }
  return t
}

/** Splits a product's stock across its colour variants, the same way the product editor does. */
export function variantStock(colours: string[] | undefined, total: number) {
  if (!colours?.length) return []
  const base = Math.floor(total / colours.length)
  return colours.map((name, i) => ({ name, stock: base + (i < total % colours.length ? 1 : 0) }))
}

export type AdminCategory = { id: string; name: string; description: string; image: string; order: number; active: boolean }

export const adminCategories: AdminCategory[] = collections.map((c, i) => ({
  id: c.id, name: c.name, description: c.tagline, image: c.image, order: i + 1, active: true,
}))

/** Sample photos the prototype's upload boxes offer instead of a real upload. */
export const sampleImages: string[] = Object.values(IMG)

export const today = () => new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
