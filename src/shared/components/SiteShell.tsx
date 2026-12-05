import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Heart, Menu, Search, ShoppingBag, User, X, Instagram, Facebook, MessageCircle, Music2, Check } from 'lucide-react'
import { useShop, cartTotals } from '../store'
import { Logo, Sparkle } from './ui'

export const NAV = [
  { label: 'Home', page: 'home' },
  { label: 'New Arrivals', page: 'shop', params: { filter: 'new' } },
  { label: 'Shop All', page: 'shop' },
  { label: 'Hair Candy', page: 'collection', params: { id: 'hair-candy' } },
  { label: 'Study Bunny', page: 'collection', params: { id: 'study-bunny' } },
  { label: 'Charm World', page: 'collection', params: { id: 'charm-world' } },
  { label: 'Pretty Things', page: 'collection', params: { id: 'pretty-things' } },
  { label: 'Gift Sets', page: 'collection', params: { id: 'giftie-corner' } },
] as const

export function SiteShell({ active, children, hideFooter }: { active?: string; children: React.ReactNode; hideFooter?: boolean }) {
  const shop = useShop()
  const [menu, setMenu] = useState(false)
  const { count } = cartTotals(shop.cart, shop.coupon)
  return (
    <div className="min-h-full bg-cream text-plum">
      <div className="bg-pink px-4 py-2 text-center text-[13px] font-semibold text-white">
        A little happiness is on its way! ♡ <span className="hidden sm:inline">· Special launch offers available now — use code <b>CUTE10</b></span>
      </div>

      <header className="sticky top-0 z-40 border-b border-line bg-cream/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-10">
          <button onClick={() => setMenu(true)} className="-ml-2 grid h-10 w-10 place-items-center rounded-full hover:bg-blush-soft xl:hidden" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <Logo onClick={() => shop.navigate('home')} />
          <nav className="mx-auto hidden items-center gap-0.5 xl:flex">
            {NAV.map((n) => {
              const isActive = active === n.label
              return (
                <button
                  key={n.label}
                  onClick={() => shop.navigate(n.page, 'params' in n ? { ...n.params } : undefined)}
                  className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[14px] font-bold transition-colors duration-150 ${isActive ? 'bg-blush-soft text-pink' : 'text-plum hover:text-pink'}`}
                >
                  {n.label}
                </button>
              )
            })}
          </nav>
          <div className="ml-auto flex items-center gap-0.5 xl:ml-0">
            <IconBtn label="Search" onClick={() => shop.navigate('search')}><Search className="h-5 w-5" /></IconBtn>
            <IconBtn label="Account" onClick={() => shop.navigate('account')} className="hidden sm:grid"><User className="h-5 w-5" /></IconBtn>
            <IconBtn label="Wishlist" onClick={() => shop.navigate('wishlist')} badge={shop.wishlist.length} badgeTone="purple"><Heart className="h-5 w-5" /></IconBtn>
            <IconBtn label="Shopping bag" onClick={() => shop.navigate('cart')} badge={count}><ShoppingBag className="h-5 w-5" /></IconBtn>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menu && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-plum/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => setMenu(false)} />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-[86%] max-w-sm flex-col bg-cream p-5"
              initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
            >
              <div className="flex items-center justify-between">
                <Logo onClick={() => { shop.navigate('home'); setMenu(false) }} />
                <button onClick={() => setMenu(false)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-blush-soft" aria-label="Close menu"><X className="h-5 w-5" /></button>
              </div>
              <nav className="mt-6 flex flex-col">
                {NAV.map((n) => (
                  <button key={n.label} onClick={() => { shop.navigate(n.page, 'params' in n ? { ...n.params } : undefined); setMenu(false) }} className={`border-b border-line py-3.5 text-left font-display text-xl ${active === n.label ? 'text-pink' : 'text-plum'}`}>
                    {n.label}
                  </button>
                ))}
              </nav>
              <div className="mt-auto grid grid-cols-2 gap-2 pt-6">
                <button onClick={() => { shop.navigate('account'); setMenu(false) }} className="rounded-2xl bg-white px-4 py-3 text-left text-sm font-bold">My Account</button>
                <button onClick={() => { shop.navigate('account', { tab: 'tracking' }); setMenu(false) }} className="rounded-2xl bg-white px-4 py-3 text-left text-sm font-bold">Track Order</button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <main>{children}</main>

      {!hideFooter && <Footer />}

      <AnimatePresence>
        {shop.notice && (
          <motion.div
            key={shop.notice.id}
            initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="fixed bottom-24 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-plum px-5 py-3 text-sm font-bold text-white shadow-lg md:bottom-8"
            role="status"
          >
            <Check className="h-4 w-4 text-mint" /> {shop.notice.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function IconBtn({ children, label, onClick, badge, badgeTone = 'pink', className = '' }: { children: React.ReactNode; label: string; onClick: () => void; badge?: number; badgeTone?: 'pink' | 'purple'; className?: string }) {
  return (
    <button onClick={onClick} aria-label={label} className={`relative grid h-10 w-10 place-items-center rounded-full text-plum transition-colors duration-150 hover:bg-blush-soft hover:text-pink ${className}`}>
      {children}
      {!!badge && (
        <span className={`absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-extrabold text-white ${badgeTone === 'pink' ? 'bg-pink' : 'bg-purple'}`}>{badge}</span>
      )}
    </button>
  )
}

function Footer() {
  const shop = useShop()
  const [email, setEmail] = useState('')
  const cols: { title: string; links: [string, () => void][] }[] = [
    { title: 'Shop', links: [
      ['Shop All', () => shop.navigate('shop')],
      ['New Arrivals', () => shop.navigate('shop', { filter: 'new' })],
      ['Hair Candy', () => shop.navigate('collection', { id: 'hair-candy' })],
      ['Study Bunny', () => shop.navigate('collection', { id: 'study-bunny' })],
      ['Charm World', () => shop.navigate('collection', { id: 'charm-world' })],
      ['Pretty Things', () => shop.navigate('collection', { id: 'pretty-things' })],
      ['Gift Sets', () => shop.navigate('collection', { id: 'giftie-corner' })],
    ] },
    { title: 'Customer Care', links: [
      ['Contact Us', () => shop.navigate('contact')],
      ['FAQs', () => shop.navigate('faq')],
      ['Delivery Information', () => shop.navigate('policy', { doc: 'delivery' })],
      ['Returns and Refunds', () => shop.navigate('policy', { doc: 'returns' })],
      ['Order Tracking', () => shop.navigate('account', { tab: 'tracking' })],
    ] },
    { title: 'Information', links: [
      ['About LIYONSA', () => shop.navigate('about')],
      ['Privacy Policy', () => shop.navigate('policy', { doc: 'privacy' })],
      ['Terms and Conditions', () => shop.navigate('policy', { doc: 'terms' })],
    ] },
  ]
  return (
    <footer className="mt-20 bg-plum text-white/85">
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_2fr]">
          <div className="max-w-sm">
            <div className="inline-flex items-center gap-1 font-display text-3xl font-semibold text-blush">
              LIYONSA ♡ <Sparkle className="-mt-4 h-4 w-4 text-lavender" />
            </div>
            <p className="mt-2 font-display text-lg text-white">Little things. Lovely feelings.</p>
            <p className="mt-3 text-sm leading-relaxed text-white/70">A Sri Lankan online store for cute, Korean-inspired accessories, stationery and gifts — carefully picked and lovingly packed.</p>
            <form onSubmit={(e) => { e.preventDefault(); if (email) { shop.toast('You’re in the cute loop! ♡'); setEmail('') } }} className="mt-6 flex gap-2 rounded-full bg-white/10 p-1.5">
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Your email" className="min-w-0 flex-1 bg-transparent px-3 text-sm text-white outline-none placeholder:text-white/50" />
              <button className="h-9 shrink-0 rounded-full bg-pink px-4 text-sm font-bold text-white hover:bg-pink-deep">Subscribe</button>
            </form>
            <div className="mt-6 flex gap-2">
              {[Instagram, Music2, Facebook, MessageCircle].map((I, i) => (
                <a key={i} href="#" onClick={(e) => e.preventDefault()} aria-label={['Instagram', 'TikTok', 'Facebook', 'WhatsApp'][i]} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 transition-colors duration-150 hover:bg-pink">
                  <I className="h-[18px] w-[18px]" />
                </a>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {cols.map((c) => (
              <div key={c.title}>
                <h4 className="font-display text-base font-medium text-white">{c.title}</h4>
                <ul className="mt-3 space-y-2">
                  {c.links.map(([l, fn]) => (
                    <li key={l}><button onClick={fn} className="text-left text-sm text-white/70 hover:text-blush">{l}</button></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-4 border-t border-white/15 pt-6 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {['Cash on Delivery', 'Visa', 'Mastercard', 'Bank Transfer'].map((m) => (
              <span key={m} className="rounded-md border border-white/20 px-2 py-1 font-semibold text-white/80">{m}</span>
            ))}
          </div>
          <p>© 2025 LIYONSA. All rights reserved. · Made with love ♡ in Sri Lanka</p>
        </div>
      </div>
    </footer>
  )
}
