import type { AdminOrder } from './data'

/* ------------------------------------------------------------------ */
/* Customers                                                           */
/* ------------------------------------------------------------------ */

export type Address = { id: string; label: string; line: string; city: string; district: string; phone: string; isDefault: boolean }
export type CustomerNote = { id: string; date: string; by: string; text: string }

export type Customer = {
  id: string
  name: string
  phone: string
  email: string
  city: string
  joined: string
  addresses: Address[]
  notes: CustomerNote[]
  /** Orders placed before the sample order list starts. */
  prior: { orders: number; spent: number }
}

const addr = (id: string, label: string, line: string, city: string, district: string, phone: string, isDefault = true): Address => ({ id, label, line, city, district, phone, isDefault })

export const customers: Customer[] = [
  { id: 'c1', name: 'Sanduni Perera', phone: '077 123 4567', email: 'sanduni.p@gmail.com', city: 'Nugegoda', joined: '02 Feb 2025',
    addresses: [addr('a1', 'Home', '24/3 Stanley Thilakaratne Mawatha', 'Nugegoda', 'Colombo', '077 123 4567'), addr('a2', 'Hostel', 'Girls’ Hostel, University of Sri Jayewardenepura', 'Gangodawila', 'Colombo', '077 123 4567', false)],
    notes: [{ id: 'n1', date: '20 May 2025', by: 'Amaya', text: 'Prefers COD. Likes pastel colours. Asked to be told when lavender claw clips are back.' }],
    prior: { orders: 5, spent: 12060 } },
  { id: 'c2', name: 'Hiruni Perera', phone: '070 118 4421', email: 'hiruni.perera@yahoo.com', city: 'Colombo 05', joined: '18 Feb 2025',
    addresses: [addr('a3', 'Home', '7 Elibank Road', 'Colombo 05', 'Colombo', '070 118 4421')], notes: [], prior: { orders: 3, spent: 7800 } },
  { id: 'c3', name: 'Nethmi Kumari', phone: '071 455 2390', email: 'nethmik@gmail.com', city: 'Kandy', joined: '09 Mar 2025',
    addresses: [addr('a4', 'Home', '112 Peradeniya Road', 'Kandy', 'Kandy', '071 455 2390')], notes: [{ id: 'n2', date: '14 Jun 2025', by: 'Amaya', text: 'Called to confirm address. Gate is at the back lane.' }], prior: { orders: 2, spent: 3150 } },
  { id: 'c4', name: 'Methmi Wijesekara', phone: '078 443 1200', email: '', city: 'Gampaha', joined: '21 Mar 2025',
    addresses: [addr('a5', 'Home', '56 Yakkala Road', 'Gampaha', 'Gampaha', '078 443 1200')], notes: [], prior: { orders: 2, spent: 5120 } },
  { id: 'c5', name: 'Tharushi Silva', phone: '075 330 9987', email: 'tharu.silva@gmail.com', city: 'Kurunegala', joined: '04 Apr 2025',
    addresses: [addr('a6', 'Home', '18 Puttalam Road', 'Kurunegala', 'Kurunegala', '075 330 9987')], notes: [], prior: { orders: 1, spent: 1380 } },
  { id: 'c6', name: 'Ishara Fernando', phone: '076 223 8810', email: 'ishara.f@outlook.com', city: 'Negombo', joined: '15 Apr 2025',
    addresses: [addr('a7', 'Home', '3 Lewis Place', 'Negombo', 'Gampaha', '076 223 8810'), addr('a8', 'Office', 'Level 2, 45 Main Street', 'Negombo', 'Gampaha', '076 223 8810', false)], notes: [], prior: { orders: 1, spent: 1890 } },
  { id: 'c7', name: 'Kavindi Rathnayake', phone: '071 776 2201', email: '', city: 'Matara', joined: '10 Jun 2025',
    addresses: [addr('a9', 'Home', '90 Anagarika Dharmapala Mawatha', 'Matara', 'Matara', '071 776 2201')], notes: [], prior: { orders: 0, spent: 0 } },
  { id: 'c8', name: 'Dilmi Jayasinghe', phone: '077 902 1144', email: 'dilmi.j@gmail.com', city: 'Galle', joined: '12 Jun 2025',
    addresses: [addr('a10', 'Home', '14 Church Street, Fort', 'Galle', 'Galle', '077 902 1144')], notes: [], prior: { orders: 0, spent: 0 } },
  { id: 'c9', name: 'Ayesha Nazeer', phone: '072 889 0012', email: 'ayesha.nz@gmail.com', city: 'Colombo 06', joined: '30 Apr 2025',
    addresses: [addr('a11', 'Home', '22 Hampden Lane', 'Colombo 06', 'Colombo', '072 889 0012')], notes: [], prior: { orders: 2, spent: 2940 } },
  { id: 'c10', name: 'Rashmi Gunawardena', phone: '076 501 7723', email: '', city: 'Kalutara', joined: '08 Jun 2025',
    addresses: [addr('a12', 'Home', '5 Station Road', 'Kalutara', 'Kalutara', '076 501 7723')], notes: [{ id: 'n3', date: '09 Jun 2025', by: 'Amaya', text: 'Cancelled LY-10426: ordered the wrong pencil case colour. Offered to reorder.' }], prior: { orders: 0, spent: 0 } },
  { id: 'c11', name: 'Pabasara Dias', phone: '070 664 3390', email: 'pabasara.d@gmail.com', city: 'Jaffna', joined: '22 May 2025',
    addresses: [addr('a13', 'Home', '41 Stanley Road', 'Jaffna', 'Jaffna', '070 664 3390')], notes: [{ id: 'n4', date: '10 Jun 2025', by: 'Amaya', text: 'Returned ring set (too small). Refunded in full to card.' }], prior: { orders: 1, spent: 1290 } },
  { id: 'c12', name: 'Senuri Bandara', phone: '077 210 5567', email: 'senuri.b@icloud.com', city: 'Anuradhapura', joined: '01 Jun 2025',
    addresses: [addr('a14', 'Home', '9 Maithripala Senanayake Mawatha', 'Anuradhapura', 'Anuradhapura', '077 210 5567')], notes: [], prior: { orders: 0, spent: 0 } },
]

const digits = (s: string) => s.replace(/\D/g, '')

/** Sample-list orders that belong to this customer (matched on mobile number). */
export const ordersOf = (c: Pick<Customer, 'phone'>, orders: AdminOrder[]) => orders.filter((o) => digits(o.phone) === digits(c.phone))

/** Totals across the sample order list plus earlier orders. Cancelled and returned orders don't count as spend. */
export function customerStats(c: Customer, orders: AdminOrder[]) {
  const mine = ordersOf(c, orders)
  const counted = mine.filter((o) => o.status !== 'Cancelled' && o.status !== 'Returned')
  const total = c.prior.orders + mine.length
  const spent = c.prior.spent + counted.reduce((s, o) => s + o.total, 0)
  const paidOrders = c.prior.orders + counted.length
  return { orders: total, spent, paidOrders, avg: paidOrders ? Math.round(spent / paidOrders) : 0, last: mine[0]?.date ?? (c.prior.orders ? 'Before Jun 2025' : '—') }
}

/** WhatsApp link for a Sri Lankan mobile number such as 077 123 4567. */
export const whatsappLink = (phone: string) => {
  const d = digits(phone)
  return `https://wa.me/${d.startsWith('0') ? `94${d.slice(1)}` : d}`
}

/* ------------------------------------------------------------------ */
/* Coupons                                                             */
/* ------------------------------------------------------------------ */

export type Coupon = {
  code: string
  type: 'Percentage' | 'Fixed'
  value: number
  /** Minimum order subtotal (Rs.). 0 = no minimum. */
  min: number
  /** ISO date (yyyy-mm-dd), inclusive. Empty = never expires. */
  expires: string
  used: number
  /** Total uses allowed. 0 = unlimited. */
  limit: number
  active: boolean
  note?: string
}

const isoIn = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}
export const isoToday = () => isoIn(0)

/** Sample expiry dates are relative to today, so the prototype always shows a realistic mix. */
export const coupons: Coupon[] = [
  { code: 'CUTE10', type: 'Percentage', value: 10, min: 1500, expires: isoIn(45), used: 84, limit: 300, active: true, note: 'Instagram bio code' },
  { code: 'HELLOLOVE', type: 'Fixed', value: 300, min: 2000, expires: isoIn(12), used: 41, limit: 100, active: true, note: 'Welcome code for newsletter subscribers' },
  { code: 'BESTIE200', type: 'Fixed', value: 200, min: 1500, expires: isoIn(70), used: 12, limit: 150, active: true },
  { code: 'LAUNCH15', type: 'Percentage', value: 15, min: 2500, expires: isoIn(-20), used: 200, limit: 200, active: true, note: 'Store launch week' },
  { code: 'TIKTOK5', type: 'Percentage', value: 5, min: 0, expires: '', used: 7, limit: 0, active: false, note: 'Paused until the next TikTok campaign' },
]

export type CouponState = 'Active' | 'Inactive' | 'Expired' | 'Used up'
export const couponState = (c: Coupon): CouponState =>
  !c.active ? 'Inactive' : c.expires && c.expires < isoToday() ? 'Expired' : c.limit && c.used >= c.limit ? 'Used up' : 'Active'

export const couponLabel = (c: Pick<Coupon, 'type' | 'value'>) => (c.type === 'Percentage' ? `${c.value}% off` : `Rs. ${c.value.toLocaleString('en-LK')} off`)

export const couponDiscount = (c: Pick<Coupon, 'type' | 'value'>, subtotal: number) =>
  Math.min(subtotal, c.type === 'Percentage' ? Math.round((subtotal * c.value) / 100) : c.value)

export const fmtIso = (iso: string) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'No expiry')

/* ------------------------------------------------------------------ */
/* Reviews                                                             */
/* ------------------------------------------------------------------ */

export type ReviewStatus = 'Pending' | 'Published' | 'Hidden'
export type Review = { id: string; name: string; product: string; rating: number; text: string; date: string; status: ReviewStatus; order?: string; reply?: string }

export const reviews: Review[] = [
  { id: 'r9', name: 'Dilmi J.', product: 'bunny-notebook', rating: 5, text: 'The paper is thick enough for gel pens with no bleed-through. Already ordered another one for my sister.', date: '14 Jun 2025', status: 'Pending', order: 'LY-10434' },
  { id: 'r8', name: 'Ishara', product: 'teddy-gift-box', rating: 3, text: 'Cute box but delivery took longer than I hoped. The teddy is adorable though.', date: '13 Jun 2025', status: 'Pending', order: 'LY-10435' },
  { id: 'r1', name: 'Sanduni', product: 'claw-clip-multipack', rating: 5, text: 'The colours are even softer in person. I wear a different one every day now.', date: '12 Jun 2025', status: 'Published', reply: 'Yay, thank you Sanduni! Lavender is coming back next week ♡' },
  { id: 'r2', name: 'Hiruni P.', product: 'bunny-bag-charm', rating: 5, text: 'So fluffy! It came wrapped in tissue with a little note.', date: '11 Jun 2025', status: 'Published', order: 'LY-10433' },
  { id: 'r3', name: 'Tharushi', product: 'pastel-gel-pens', rating: 4, text: 'Writes smoothly. Wish there were more colours.', date: '10 Jun 2025', status: 'Pending' },
  { id: 'r4', name: 'Anonymous', product: 'heart-necklace', rating: 2, text: 'Chain was a bit shorter than I expected.', date: '09 Jun 2025', status: 'Pending' },
  { id: 'r7', name: 'Kavindi R.', product: 'heart-necklace', rating: 5, text: 'Wore it to a wedding and got so many compliments. Looks more expensive than it is.', date: '08 Jun 2025', status: 'Published', order: 'LY-10430' },
  { id: 'r5', name: 'Nethmi K.', product: 'teddy-gift-box', rating: 5, text: 'Bought this for my sister’s birthday and she loved it.', date: '07 Jun 2025', status: 'Published' },
  { id: 'r6', name: 'spam_user', product: 'satin-scrunchie', rating: 1, text: 'Visit my site for cheap…', date: '06 Jun 2025', status: 'Hidden' },
]
