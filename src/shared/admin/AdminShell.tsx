import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  LayoutDashboard, ShoppingCart, Package, Tags, Boxes, Truck, ReceiptText, Users, TicketPercent, Star, BarChart3, LayoutTemplate, Settings,
  ChevronsLeft, ChevronsRight, Menu, X, Bell, Search, ExternalLink, Check,
} from 'lucide-react'
import { twMerge } from 'tailwind-merge'
import { useShop } from '../store'
import { Sparkle } from '../components/ui'
import { LOW_STOCK_THRESHOLD } from './stock'

export const ADMIN_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ShoppingCart, count: 4 },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'suppliers', label: 'Suppliers', icon: Truck },
  { id: 'purchases', label: 'Purchases', icon: ReceiptText },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'discounts', label: 'Discounts & Coupons', icon: TicketPercent },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'content', label: 'Website Content', icon: LayoutTemplate },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export function AdminShell({ active, title, subtitle, actions, children }: { active: string; title: string; subtitle?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  const shop = useShop()
  const [collapsed, setCollapsed] = useState(false)
  const [mobile, setMobile] = useState(false)
  const lowStock = Object.values(shop.stock).filter((n) => n <= LOW_STOCK_THRESHOLD).length
  const pendingReviews = shop.reviews.filter((r) => r.status === 'Pending').length

  const nav = (compact: boolean) => (
    <nav className="flex flex-col gap-0.5">
      {ADMIN_NAV.map(({ id, label, icon: Icon, count: fixed }) => {
        const count = id === 'inventory' ? lowStock : id === 'reviews' ? pendingReviews : fixed
        const on = active === id
        return (
          <button
            key={id}
            onClick={() => { shop.navigate(id); setMobile(false) }}
            title={compact ? label : undefined}
            className={twMerge(
              'relative flex h-10 items-center gap-3 rounded-xl text-sm font-bold transition-colors duration-150',
              compact ? 'justify-center px-0' : 'px-3',
              on ? 'bg-pink text-white' : 'text-plum-soft hover:bg-blush-soft hover:text-plum',
            )}
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            {!compact && <span className="flex-1 truncate text-left">{label}</span>}
            {!!count && !compact && <span className={`rounded-full px-1.5 text-[11px] font-extrabold ${on ? 'bg-white/25 text-white' : 'bg-blush-soft text-pink'}`}>{count}</span>}
            {!!count && compact && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-pink" />}
          </button>
        )
      })}
    </nav>
  )

  return (
    <div className="flex h-screen min-h-[640px] overflow-hidden bg-[#FFFBF6] text-plum">
      <aside className={`hidden shrink-0 flex-col border-r border-line bg-white p-3 transition-[width] duration-200 ease-out lg:flex ${collapsed ? 'w-[72px]' : 'w-[248px]'}`}>
        <div className={`flex h-12 items-center ${collapsed ? 'justify-center' : 'justify-between px-2'}`}>
          {collapsed ? <span className="font-display text-xl font-semibold text-pink">L♡</span> : (
            <span className="relative font-display text-xl font-semibold text-pink">LIYONSA ♡<Sparkle className="absolute -right-3 -top-1 h-3 w-3 text-purple" /><span className="ml-3 rounded-md bg-lavender/40 px-1.5 py-0.5 align-middle font-sans text-[10px] font-extrabold uppercase tracking-wider text-purple">Admin</span></span>
          )}
        </div>
        <div className="mt-3 min-h-0 flex-1 overflow-y-auto">{nav(collapsed)}</div>
        <button onClick={() => setCollapsed(!collapsed)} className="mt-2 flex h-10 items-center justify-center gap-2 rounded-xl text-sm font-bold text-plum-soft hover:bg-cream" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" /> Collapse</>}
        </button>
      </aside>

      <AnimatePresence>
        {mobile && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-plum/30 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => setMobile(false)} />
            <motion.aside className="fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col bg-white p-3 lg:hidden" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}>
              <div className="flex h-12 items-center justify-between px-2">
                <span className="font-display text-xl font-semibold text-pink">LIYONSA ♡ <span className="font-sans text-xs text-purple">Admin</span></span>
                <button onClick={() => setMobile(false)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-cream" aria-label="Close menu"><X className="h-4 w-4" /></button>
              </div>
              <div className="mt-3 overflow-y-auto">{nav(false)}</div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-line bg-white px-4 sm:px-6">
          <button onClick={() => setMobile(true)} className="-ml-1 grid h-9 w-9 place-items-center rounded-lg hover:bg-cream lg:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <div className="relative hidden max-w-sm flex-1 md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-soft" />
            <input placeholder="Search orders, products, customers…" className="h-10 w-full rounded-xl border border-line bg-cream/60 pl-9 pr-3 text-sm outline-none focus:border-pink" />
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <a href="#" onClick={(e) => e.preventDefault()} className="hidden h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-bold text-purple hover:bg-lavender/20 sm:flex"><ExternalLink className="h-4 w-4" /> View store</a>
            <button className="relative grid h-9 w-9 place-items-center rounded-lg hover:bg-cream" aria-label="Notifications"><Bell className="h-[18px] w-[18px]" /><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-pink" /></button>
            <button onClick={() => shop.navigate('settings', { tab: 'profile' })} className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 hover:bg-cream">
              {shop.settings.profile.avatar
                ? <img src={shop.settings.profile.avatar} alt="" className="h-8 w-8 rounded-full object-cover" />
                : <span className="grid h-8 w-8 place-items-center rounded-full bg-lavender text-sm font-extrabold">{shop.settings.profile.name.trim()[0]?.toUpperCase() ?? 'A'}</span>}
              <span className="hidden text-left text-sm leading-tight sm:block"><b className="block">{shop.settings.profile.name}</b><span className="text-xs text-plum-soft">{shop.settings.profile.role}</span></span>
            </button>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:py-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <h1 className="font-display text-2xl font-semibold sm:text-3xl">{title}</h1>
                {subtitle && <p className="mt-1 text-sm text-plum-soft">{subtitle}</p>}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
            {children}
          </div>
        </main>
      </div>

      <AnimatePresence>
        {shop.notice && (
          <motion.div key={shop.notice.id} initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }} className="fixed bottom-6 right-6 z-[60] flex items-center gap-2 rounded-xl bg-plum px-4 py-3 text-sm font-bold text-white shadow-lg" role="status">
            <Check className="h-4 w-4 text-mint" /> {shop.notice.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const TONES: Record<string, string> = {
  Pending: 'bg-butter/50 text-[#7A5A00]',
  Confirmed: 'bg-lavender/40 text-purple',
  Processing: 'bg-sky/40 text-[#1E5D80]',
  Packed: 'bg-blush/60 text-pink-deep',
  Dispatched: 'bg-[#E6E0FF] text-[#4B3BB0]',
  Delivered: 'bg-mint/50 text-success',
  Cancelled: 'bg-plum/10 text-plum-soft',
  Returned: 'bg-[#FFE1D6] text-[#B4451F]',
  Paid: 'bg-mint/50 text-success',
  Unpaid: 'bg-butter/50 text-[#7A5A00]',
  Refunded: 'bg-plum/10 text-plum-soft',
  'Partially Refunded': 'bg-plum/10 text-plum-soft',
  Active: 'bg-mint/50 text-success',
  Inactive: 'bg-plum/10 text-plum-soft',
  Published: 'bg-mint/50 text-success',
  Draft: 'bg-plum/10 text-plum-soft',
  Hidden: 'bg-plum/10 text-plum-soft',
  'Low stock': 'bg-butter/50 text-[#7A5A00]',
  'Out of stock': 'bg-[#FFD9DF] text-danger',
  'In stock': 'bg-mint/50 text-success',
  Received: 'bg-mint/50 text-success',
  Ordered: 'bg-sky/40 text-[#1E5D80]',
  Archived: 'bg-plum/10 text-plum-soft',
  Sold: 'bg-sky/40 text-[#1E5D80]',
  Damaged: 'bg-[#FFD9DF] text-danger',
  Adjustment: 'bg-lavender/40 text-purple',
  Expired: 'bg-plum/10 text-plum-soft',
  'Used up': 'bg-[#FFE1D6] text-[#B4451F]',
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold ${TONES[status] ?? 'bg-cream text-plum'}`}>{status}</span>
}

export function Panel({ title, action, children, className, pad = true }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={twMerge('min-w-0 rounded-2xl border border-line bg-white', className)}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="font-display text-base font-semibold">{title}</h2>
          {action}
        </div>
      )}
      <div className={pad ? 'p-5' : ''}>{children}</div>
    </section>
  )
}

export function AdminBtn({ variant = 'primary', className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' }) {
  return (
    <button
      {...rest}
      className={twMerge(
        'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-sm font-bold transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.97] disabled:opacity-50',
        variant === 'primary' && 'bg-pink text-white hover:bg-pink-deep',
        variant === 'secondary' && 'bg-purple text-white hover:bg-[#7430C2]',
        variant === 'outline' && 'border border-line bg-white text-plum hover:border-plum/30',
        variant === 'ghost' && 'text-plum-soft hover:bg-cream hover:text-plum',
        variant === 'danger' && 'bg-danger text-white hover:bg-[#B92A43]',
        className,
      )}
    />
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150 ${on ? 'bg-pink' : 'bg-plum/15'}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-150 ease-out ${on ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
    </button>
  )
}

export function AInput({ label, className, ...rest }: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <label className={twMerge('block', className)}>
      {label && <span className="mb-1 block text-xs font-bold text-plum-soft">{label}</span>}
      <input {...rest} className="h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-plum outline-none placeholder:text-plum/35 focus:border-pink focus:ring-2 focus:ring-pink/10" />
    </label>
  )
}

export function ASelect({ label, options, className, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; options: string[] }) {
  return (
    <label className={twMerge('block', className)}>
      {label && <span className="mb-1 block text-xs font-bold text-plum-soft">{label}</span>}
      <select {...rest} className="h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-plum outline-none focus:border-pink">
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  )
}

export function Modal({ open, onClose, title, children, footer, width = 'max-w-lg' }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode; width?: string }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <motion.div className="absolute inset-0 bg-plum/35" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose} />
          <motion.div role="dialog" aria-label={title} className={`relative w-full ${width} rounded-2xl bg-white shadow-xl`} initial={{ opacity: 0, scale: 0.96, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}>
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h3 className="font-display text-lg font-semibold">{title}</h3>
              <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-cream" aria-label="Close"><X className="h-4 w-4" /></button>
            </div>
            <div className="max-h-[70vh] overflow-y-auto p-5">{children}</div>
            {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3.5">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <th className={twMerge('whitespace-nowrap px-4 py-3 text-left text-xs font-extrabold uppercase tracking-wider text-plum-soft', className)}>{children}</th>
}
export function Td({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <td className={twMerge('whitespace-nowrap px-4 py-3', className)}>{children}</td>
}
