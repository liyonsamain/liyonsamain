import { collections, IMG, products } from '../data/catalog'

/* ------------------------------------------------------------------ */
/* Website content                                                     */
/* ------------------------------------------------------------------ */

export type Banner = { id: string; headline: string; text: string; button: string; link: string; image: string; active: boolean }

export type SiteContent = {
  announcement: { show: boolean; text: string; extra: string }
  hero: { headline: string; text: string; image: string; primary: string; secondary: string }
  banners: Banner[]
  /** Collection ids in homepage order; ones not listed are hidden from the homepage. */
  featured: string[]
  newArrivals: string[]
  bestSellers: string[]
}

export const LINK_OPTIONS = ['Shop All', 'New Arrivals', 'Best Sellers', 'Gift Sets', ...collections.map((c) => c.name)]

export const defaultContent: SiteContent = {
  announcement: { show: true, text: 'A little happiness is on its way! ♡', extra: 'Special launch offers available now — use code CUTE10' },
  hero: {
    headline: 'Little Things. Lovely Feelings.',
    text: 'Discover your next favourite little thing. From cute accessories to everyday essentials, find something lovely at LIYONSA.',
    image: IMG.hero,
    primary: 'Shop New Arrivals',
    secondary: 'Explore Collections',
  },
  banners: [
    { id: 'b1', headline: 'Your Daily Dose of Cute ♡', text: 'Find little things that make ordinary days feel special.', button: 'Explore the Collection', link: 'Shop All', image: IMG.packaging, active: true },
    { id: 'b2', headline: 'Back to Study, Bunny!', text: 'Notebooks, gel pens and stickers for a brand-new term.', button: 'Shop Study Bunny', link: 'Study Bunny', image: IMG.studyBunny, active: false },
  ],
  featured: collections.map((c) => c.id),
  newArrivals: products.filter((p) => p.isNew).slice(0, 8).map((p) => p.id),
  bestSellers: products.filter((p) => p.badge === 'Best Seller' || p.badge === 'Trending' || p.badge === 'Customer Favourite').slice(0, 8).map((p) => p.id),
}

/* ------------------------------------------------------------------ */
/* Newsletter                                                          */
/* ------------------------------------------------------------------ */

export type Subscriber = { email: string; date: string; source: 'Homepage' | 'Checkout' | 'Footer' | 'Pop-up stall'; status: 'Subscribed' | 'Unsubscribed' }

export const subscribers: Subscriber[] = [
  { email: 'sanduni.p@gmail.com', date: '13 Jun 2025', source: 'Checkout', status: 'Subscribed' },
  { email: 'dilmi.j@gmail.com', date: '13 Jun 2025', source: 'Homepage', status: 'Subscribed' },
  { email: 'kaveesha.r@gmail.com', date: '12 Jun 2025', source: 'Footer', status: 'Subscribed' },
  { email: 'nethmik@gmail.com', date: '10 Jun 2025', source: 'Checkout', status: 'Subscribed' },
  { email: 'tharu.silva@gmail.com', date: '08 Jun 2025', source: 'Homepage', status: 'Subscribed' },
  { email: 'imashi.w@yahoo.com', date: '05 Jun 2025', source: 'Footer', status: 'Unsubscribed' },
  { email: 'ishara.f@outlook.com', date: '02 Jun 2025', source: 'Checkout', status: 'Subscribed' },
  { email: 'hiruni.perera@yahoo.com', date: '28 May 2025', source: 'Homepage', status: 'Subscribed' },
  { email: 'sachini.m@gmail.com', date: '20 May 2025', source: 'Footer', status: 'Subscribed' },
  { email: 'ayesha.nz@gmail.com', date: '14 Apr 2025', source: 'Pop-up stall', status: 'Subscribed' },
  { email: 'nadeesha.k@gmail.com', date: '14 Apr 2025', source: 'Pop-up stall', status: 'Subscribed' },
  { email: 'oshadi.p@icloud.com', date: '13 Apr 2025', source: 'Pop-up stall', status: 'Unsubscribed' },
  { email: 'pabasara.d@gmail.com', date: '30 Mar 2025', source: 'Homepage', status: 'Subscribed' },
  { email: 'senuri.b@icloud.com', date: '22 Mar 2025', source: 'Checkout', status: 'Subscribed' },
]

/* ------------------------------------------------------------------ */
/* Store settings                                                      */
/* ------------------------------------------------------------------ */

export type Settings = {
  store: { name: string; tagline: string; logo: string; currency: 'LKR'; orderPrefix: string }
  contact: { email: string; phone: string; whatsapp: string; address: string; hours: string; instagram: string; tiktok: string; facebook: string }
  delivery: { fee: number; freeOver: number; courierCost: number; estimate: string; outstation: string; note: string }
  payments: { cod: boolean; codMax: number; online: boolean; onlineProvider: string }
  orders: { guestCheckout: boolean; autoConfirmPaid: boolean; cancelWindowHours: number; notifyEmail: string; notifyWhatsapp: boolean }
  inventory: { lowStock: number; hideOutOfStock: boolean; allowBackorders: boolean }
  profile: { name: string; role: string; email: string; phone: string; avatar: string }
}

/** Contact details are placeholders until the business confirms them. */
export const defaultSettings: Settings = {
  store: { name: 'LIYONSA', tagline: 'Little things. Lovely feelings.', logo: '', currency: 'LKR', orderPrefix: 'LY-' },
  contact: { email: 'hello@liyonsa.lk', phone: '07X XXX XXXX', whatsapp: '07X XXX XXXX', address: '[Business address]', hours: 'Mon–Sat, 9 am – 6 pm', instagram: 'https://instagram.com/liyonsa', tiktok: 'https://tiktok.com/@liyonsa', facebook: 'https://facebook.com/liyonsa' },
  delivery: { fee: 400, freeOver: 5000, courierCost: 350, estimate: '[2–3 working days] within Colombo & suburbs', outstation: '[3–5 working days] outstation', note: 'Delivery times are estimates and may vary during holidays and sale periods.' },
  payments: { cod: true, codMax: 15000, online: false, onlineProvider: '' },
  orders: { guestCheckout: true, autoConfirmPaid: true, cancelWindowHours: 12, notifyEmail: 'orders@liyonsa.lk', notifyWhatsapp: true },
  inventory: { lowStock: 10, hideOutOfStock: false, allowBackorders: false },
  profile: { name: 'Amaya', role: 'Owner', email: 'amaya@liyonsa.lk', phone: '07X XXX XXXX', avatar: '' },
}
