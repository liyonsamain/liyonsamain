export type Supplier = {
  id: string
  name: string
  contact: string
  phone: string
  email: string
  address: string
  notes: string
  status: 'Active' | 'Inactive'
  /** Purchases made before the purchase log in this prototype starts (sample, LKR). */
  historic: number
}

export type PurchaseLine = { product: string; qty: number; cost: number }
export type PurchaseStatus = 'Ordered' | 'Received' | 'Cancelled'

export type Purchase = {
  id: string
  supplier: string
  date: string
  items: PurchaseLine[]
  shipping: number
  other: number
  status: PurchaseStatus
  /** Supplier invoice or reference number. */
  ref?: string
  notes?: string
  received?: string
}

const lines = (items: [string, number, number][]): PurchaseLine[] => items.map(([product, qty, cost]) => ({ product, qty, cost }))

export const purchases: Purchase[] = [
  { id: 'PO-0220', supplier: 's3', date: '14 Jun 2025', items: lines([['bunny-notebook', 40, 245], ['pencil-case', 30, 310], ['washi-tape-set', 24, 280]]), shipping: 9800, other: 0, status: 'Ordered', ref: 'SSH-88213', notes: 'Air freight. Supplier says 7–10 days.' },
  { id: 'PO-0219', supplier: 's1', date: '12 Jun 2025', items: lines([['heart-sticky-notes', 100, 95], ['kawaii-sticker-pack', 120, 110]]), shipping: 2500, other: 0, status: 'Received', ref: 'PFW-4471', received: '12 Jun 2025' },
  { id: 'PO-0218', supplier: 's2', date: '05 Jun 2025', items: lines([['claw-clip-multipack', 40, 520], ['satin-scrunchie', 80, 160], ['ribbon-hair-bow', 50, 210]]), shipping: 18500, other: 4200, status: 'Received', ref: 'YW-2025-0611', notes: 'Other costs: customs clearance.', received: '05 Jun 2025' },
  { id: 'PO-0217', supplier: 's3', date: '28 May 2025', items: lines([['bunny-notebook', 60, 240], ['pastel-gel-pens', 60, 190], ['washi-tape-set', 30, 280]]), shipping: 12800, other: 0, status: 'Received', ref: 'SSH-87102', received: '03 Jun 2025' },
  { id: 'PO-0216', supplier: 's4', date: '20 May 2025', items: lines([['cute-phone-charm', 50, 220], ['beaded-phone-strap', 60, 180]]), shipping: 0, other: 1500, status: 'Received', notes: 'Other costs: packaging bags.', received: '21 May 2025' },
  { id: 'PO-0215', supplier: 's5', date: '02 May 2025', items: lines([['teddy-gift-box', 20, 690], ['birthday-gift-set', 15, 880]]), shipping: 1200, other: 0, status: 'Cancelled', notes: 'Supplier could not deliver before the launch.' },
]

export const suppliers: Supplier[] = [
  { id: 's1', name: 'Pettah Fancy Wholesale', contact: 'Mr. Rizwan', phone: '011 243 8890', email: 'orders@pettahfancy.lk', address: '112 Main Street, Colombo 11', notes: 'Cash on pickup. Best prices on stickers and sticky notes.', status: 'Active', historic: 161300 },
  { id: 's2', name: 'Yiwu Little Goods Co.', contact: 'Lily Chen', phone: '+86 579 8555 0123', email: 'lily@yiwulittle.cn', address: 'Yiwu, Zhejiang, China', notes: 'MOQ 20 per design. Pay 30% deposit by bank transfer.', status: 'Active', historic: 346000 },
  { id: 's3', name: 'Seoul Stationery Hub', contact: 'Min-ji Park', phone: '+82 2 555 0198', email: 'sales@seoulstationery.kr', address: 'Mapo-gu, Seoul, Korea', notes: '', status: 'Active', historic: 111200 },
  { id: 's4', name: 'Kandy Craft Beads', contact: 'Mrs. Dilrukshi', phone: '081 222 4471', email: 'kandybeads@gmail.com', address: '45 Peradeniya Road, Kandy', notes: 'Handmade beaded charms. Order 2 weeks ahead.', status: 'Active', historic: 41000 },
  { id: 's5', name: 'Colombo Gift Packaging', contact: 'Mr. Asanka', phone: '011 256 7712', email: 'asanka@cgpack.lk', address: 'Dematagoda, Colombo 09', notes: '', status: 'Inactive', historic: 38900 },
]

export const purchaseSubtotal = (p: Pick<Purchase, 'items'>) => p.items.reduce((s, l) => s + l.qty * l.cost, 0)
export const purchaseTotal = (p: Pick<Purchase, 'items' | 'shipping' | 'other'>) => purchaseSubtotal(p) + p.shipping + p.other
export const purchaseUnits = (p: Pick<Purchase, 'items'>) => p.items.reduce((s, l) => s + l.qty, 0)

/** Unit cost including a share of shipping and other costs, split by line value. */
export const landedCost = (p: Pick<Purchase, 'items' | 'shipping' | 'other'>, line: PurchaseLine) => {
  const sub = purchaseSubtotal(p)
  if (!sub || !line.qty) return line.cost
  return Math.round(line.cost + ((line.qty * line.cost) / sub) * (p.shipping + p.other) / line.qty)
}

/** All-time spend with a supplier: sample history plus received purchases in the log. */
export const supplierSpend = (s: Supplier, list: Purchase[]) =>
  s.historic + list.filter((p) => p.supplier === s.id && p.status === 'Received').reduce((t, p) => t + purchaseTotal(p), 0)

export const nextPurchaseId = (list: Purchase[]) =>
  `PO-${String(Math.max(0, ...list.map((p) => Number(p.id.slice(3)) || 0)) + 1).padStart(4, '0')}`
