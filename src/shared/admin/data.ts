import { products } from '../data/catalog'

export type OrderStatus = 'Pending' | 'Confirmed' | 'Processing' | 'Packed' | 'Dispatched' | 'Delivered' | 'Cancelled' | 'Returned'
export type PayStatus = 'Paid' | 'Unpaid' | 'Refunded' | 'Partially Refunded'

export const ORDER_STATUSES: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Packed', 'Dispatched', 'Delivered', 'Cancelled', 'Returned']

export type AdminOrder = {
  id: string
  customer: string
  phone: string
  city: string
  date: string
  items: { productId: string; qty: number }[]
  total: number
  method: 'COD' | 'Online'
  pay: PayStatus
  status: OrderStatus
}

const o = (id: string, customer: string, phone: string, city: string, date: string, items: [string, number][], method: 'COD' | 'Online', pay: PayStatus, status: OrderStatus): AdminOrder => {
  const list = items.map(([productId, qty]) => ({ productId, qty }))
  const sub = list.reduce((s, l) => s + (products.find((p) => p.id === l.productId)?.price ?? 0) * l.qty, 0)
  return { id, customer, phone, city, date, items: list, total: sub + (sub >= 5000 ? 0 : 400), method, pay, status }
}

export const adminOrders: AdminOrder[] = [
  o('LY-10436', 'Nethmi Kumari', '071 455 2390', 'Kandy', '14 Jun 2025', [['claw-clip-multipack', 1], ['satin-scrunchie', 2]], 'COD', 'Unpaid', 'Pending'),
  o('LY-10435', 'Ishara Fernando', '076 223 8810', 'Negombo', '14 Jun 2025', [['teddy-gift-box', 1]], 'Online', 'Paid', 'Confirmed'),
  o('LY-10434', 'Dilmi Jayasinghe', '077 902 1144', 'Galle', '13 Jun 2025', [['bunny-notebook', 2], ['pastel-gel-pens', 1], ['kawaii-sticker-pack', 2]], 'COD', 'Unpaid', 'Processing'),
  o('LY-10433', 'Hiruni Perera', '070 118 4421', 'Colombo 05', '13 Jun 2025', [['bunny-bag-charm', 1], ['cute-phone-charm', 1]], 'Online', 'Paid', 'Packed'),
  o('LY-10432', 'Tharushi Silva', '075 330 9987', 'Kurunegala', '12 Jun 2025', [['quilted-makeup-pouch', 1], ['bunny-ear-headband', 1]], 'COD', 'Unpaid', 'Dispatched'),
  o('LY-10431', 'Sanduni Perera', '077 123 4567', 'Nugegoda', '12 Jun 2025', [['satin-scrunchie', 2], ['mini-plush-keychain', 1], ['gold-bow-earrings', 1]], 'COD', 'Unpaid', 'Dispatched'),
  o('LY-10430', 'Kavindi Rathnayake', '071 776 2201', 'Matara', '11 Jun 2025', [['heart-necklace', 1]], 'Online', 'Paid', 'Delivered'),
  o('LY-10429', 'Methmi Wijesekara', '078 443 1200', 'Gampaha', '11 Jun 2025', [['birthday-gift-set', 1], ['ribbon-hair-bow', 2]], 'Online', 'Paid', 'Delivered'),
  o('LY-10427', 'Ayesha Nazeer', '072 889 0012', 'Colombo 06', '10 Jun 2025', [['pink-mini-claw-clip', 3]], 'COD', 'Paid', 'Delivered'),
  o('LY-10426', 'Rashmi Gunawardena', '076 501 7723', 'Kalutara', '09 Jun 2025', [['washi-tape-set', 1], ['pencil-case', 1]], 'COD', 'Unpaid', 'Cancelled'),
  o('LY-10425', 'Pabasara Dias', '070 664 3390', 'Jaffna', '08 Jun 2025', [['pearl-ring-set', 1], ['pastel-bracelet', 1]], 'Online', 'Refunded', 'Returned'),
  o('LY-10424', 'Senuri Bandara', '077 210 5567', 'Anuradhapura', '08 Jun 2025', [['friendship-charm-set', 2]], 'COD', 'Paid', 'Delivered'),
]

export * from './purchasing'
export * from './people'

/** Cost prices for products (sample). */
export const costOf = (id: string) => {
  const p = products.find((x) => x.id === id)
  return p ? Math.round(p.price * 0.42) : 0
}

export const skuOf = (id: string) => {
  const p = products.find((x) => x.id === id)
  if (p?.sku) return p.sku
  const prefixes: Record<string, string> = { 'hair-candy': 'HC', 'study-bunny': 'SB', 'charm-world': 'CW', 'pretty-things': 'PT', 'daily-cutie': 'DC', 'giftie-corner': 'GC' }
  const pre = prefixes[p?.collection ?? 'hair-candy'] ?? 'LY'
  return `${pre}-${String(products.indexOf(p!) + 101).padStart(4, '0')}`
}

export const dailySales = [
  18400, 22100, 15800, 27400, 31200, 24800, 19600, 21900, 26300, 33800, 29100, 22400, 18800, 24600,
  30500, 35200, 28700, 23300, 26900, 31800, 38400, 34100, 27600, 25200, 29800, 36600, 41200, 33900, 30400, 37800,
]

export * from './stock'
