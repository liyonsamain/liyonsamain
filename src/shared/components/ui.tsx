import React, { useState } from 'react'
import { ChevronDown, ChevronRight, Star } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { twMerge } from 'tailwind-merge'

/** Text logo: LIYONSA ♡ with a small purple sparkle. */
export function Logo({ size = 'md', onClick }: { size?: 'sm' | 'md' | 'lg'; onClick?: () => void }) {
  const text = size === 'lg' ? 'text-4xl' : size === 'sm' ? 'text-xl' : 'text-2xl'
  return (
    <button onClick={onClick} className="group relative inline-flex items-center gap-1 font-display font-semibold tracking-wide text-pink" aria-label="LIYONSA home">
      <span className={text}>LIYONSA</span>
      <span className={twMerge(text, 'leading-none')}>♡</span>
      <Sparkle className="absolute -right-3 -top-1.5 h-3.5 w-3.5 text-purple" />
    </button>
  )
}

export function Sparkle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 0c.6 5.6 2.4 8.6 12 12-9.6 3.4-11.4 6.4-12 12-.6-5.6-2.4-8.6-12-12C9.6 8.6 11.4 5.6 12 0Z" />
    </svg>
  )
}

export function HeartGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.2 5.4 3.2 1.8-2 3.3-3.2 5.4-3.2 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21Z" />
    </svg>
  )
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'soft' | 'outline'
  size?: 'sm' | 'md' | 'lg'
}

export function Button({ variant = 'primary', size = 'md', className, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      className={twMerge(
        'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-sans font-bold transition-[background-color,color,transform,box-shadow] duration-150 ease-out active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' && 'h-9 px-4 text-sm',
        size === 'md' && 'h-11 px-6 text-[15px]',
        size === 'lg' && 'h-13 px-8 text-base',
        variant === 'primary' && 'bg-pink text-white shadow-[0_6px_16px_-6px_rgba(255,46,147,0.6)] hover:bg-pink-deep',
        variant === 'secondary' && 'bg-purple text-white hover:bg-[#7430C2]',
        variant === 'soft' && 'bg-blush-soft text-plum hover:bg-blush',
        variant === 'outline' && 'border-2 border-plum/15 bg-white text-plum hover:border-pink hover:text-pink',
        variant === 'ghost' && 'text-plum hover:bg-blush-soft',
        className,
      )}
    />
  )
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} style={{ width: size, height: size }} className={i <= Math.round(value) ? 'fill-[#F5B400] text-[#F5B400]' : 'fill-line text-line'} />
      ))}
    </span>
  )
}

export function Breadcrumbs({ items }: { items: { label: string; onClick?: () => void }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-plum-soft">
      {items.map((it, i) => (
        <React.Fragment key={it.label}>
          {i > 0 && <ChevronRight className="h-3.5 w-3.5 opacity-60" />}
          {it.onClick ? (
            <button onClick={it.onClick} className="hover:text-pink">{it.label}</button>
          ) : (
            <span className="font-semibold text-plum">{it.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  )
}

export function Accordion({ items, defaultOpen = 0 }: { items: { q: string; a: React.ReactNode }[]; defaultOpen?: number }) {
  const [open, setOpen] = useState<number | null>(defaultOpen)
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((it, i) => (
        <div key={it.q}>
          <button onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-4 py-4 text-left font-display text-lg font-medium text-plum hover:text-pink" aria-expanded={open === i}>
            {it.q}
            <ChevronDown className={twMerge('h-5 w-5 shrink-0 transition-transform duration-200 ease-out', open === i && 'rotate-180')} />
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }} className="overflow-hidden">
                <div className="pb-5 text-[15px] leading-relaxed text-plum-soft">{it.a}</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  )
}

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string; optional?: boolean }

export function Field({ label, hint, error, optional, className, ...rest }: FieldProps) {
  return (
    <label className={twMerge('block', className)}>
      <span className="mb-1.5 flex items-baseline justify-between text-sm font-bold text-plum">
        {label}
        {optional && <span className="text-xs font-semibold text-plum-soft">Optional</span>}
      </span>
      <input
        {...rest}
        className={twMerge(
          'h-12 w-full rounded-2xl border-2 bg-white px-4 text-[15px] text-plum outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-plum/35 focus:border-pink focus:ring-4 focus:ring-pink/10',
          error ? 'border-danger' : 'border-line',
        )}
      />
      {error ? <span className="mt-1 block text-sm font-semibold text-danger">{error}</span> : hint ? <span className="mt-1 block text-xs text-plum-soft">{hint}</span> : null}
    </label>
  )
}

export function SectionHeading({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
      <div className="min-w-0">
        <h2 className="font-display text-3xl font-semibold text-plum sm:text-4xl">{title}</h2>
        {sub && <p className="mt-2 max-w-xl text-plum-soft">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export function PlaceholderNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-lavender bg-lavender/15 px-4 py-3 text-sm text-plum">
      <span className="font-bold text-purple">Editable placeholder · </span>
      {children}
    </div>
  )
}
