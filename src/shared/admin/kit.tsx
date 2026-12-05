import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ChevronLeft, ChevronRight, ImagePlus, Search, X } from 'lucide-react'
import { twMerge } from 'tailwind-merge'
import { AdminBtn, Modal } from './AdminShell'
import { sampleImages } from './stock'

/* ------------------------------------------------------------------ */
/* Confirmation dialog                                                 */
/* ------------------------------------------------------------------ */

export function ConfirmDialog({
  open, title, children, confirmLabel = 'Confirm', tone = 'danger', onConfirm, onClose,
}: {
  open: boolean
  title: string
  children: React.ReactNode
  confirmLabel?: string
  tone?: 'danger' | 'primary'
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      width="max-w-md"
      footer={<>
        <AdminBtn variant="ghost" onClick={onClose}>Cancel</AdminBtn>
        <AdminBtn variant={tone} onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</AdminBtn>
      </>}
    >
      <div className="flex gap-3">
        {tone === 'danger' && <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#FFF2F4] text-danger"><AlertTriangle className="h-4 w-4" /></span>}
        <div className="text-sm text-plum-soft">{children}</div>
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Pagination                                                          */
/* ------------------------------------------------------------------ */

export function usePagination<T>(items: T[], pageSize = 10) {
  const [page, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(items.length / pageSize))
  // Jump back when filtering shrinks the list below the current page.
  useEffect(() => { if (page > pages) setPage(pages) }, [page, pages])
  const current = Math.min(page, pages)
  const slice = useMemo(() => items.slice((current - 1) * pageSize, current * pageSize), [items, current, pageSize])
  return { page: current, pages, setPage, slice, total: items.length, pageSize }
}

export function Pagination({ page, pages, total, pageSize, setPage, className }: {
  page: number; pages: number; total: number; pageSize: number; setPage: (n: number) => void; className?: string
}) {
  if (total === 0) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
  return (
    <div className={twMerge('flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm', className)}>
      <span className="text-plum-soft">Showing <b className="text-plum">{from}–{to}</b> of {total}</span>
      <nav className="flex items-center gap-1" aria-label="Pagination">
        <button onClick={() => setPage(page - 1)} disabled={page === 1} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-cream disabled:opacity-30" aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
        {nums.map((n, i) => (
          <React.Fragment key={n}>
            {i > 0 && n - nums[i - 1] > 1 && <span className="px-1 text-plum-soft">…</span>}
            <button onClick={() => setPage(n)} aria-current={n === page ? 'page' : undefined} className={`h-8 min-w-8 rounded-lg px-2 font-bold transition-colors duration-150 ${n === page ? 'bg-plum text-white' : 'hover:bg-cream'}`}>{n}</button>
          </React.Fragment>
        ))}
        <button onClick={() => setPage(page + 1)} disabled={page === pages} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-cream disabled:opacity-30" aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
      </nav>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Loading skeletons                                                   */
/* ------------------------------------------------------------------ */

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={twMerge('block animate-pulse rounded-md bg-plum/[0.07]', className)} />
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div role="status" aria-label="Loading" className="divide-y divide-line">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex items-center gap-4 px-4 py-3.5">
          <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
          {Array.from({ length: cols - 1 }, (_, c) => <Skeleton key={c} className={`h-3.5 ${c === 0 ? 'flex-[2]' : 'flex-1'}`} />)}
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Search + filter bar                                                 */
/* ------------------------------------------------------------------ */

export function SearchInput({ value, onChange, placeholder = 'Search', className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <label className={twMerge('relative block min-w-[200px] flex-1', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-soft" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="h-10 w-full rounded-lg border border-line bg-white pl-9 pr-8 text-sm outline-none focus:border-pink focus:ring-2 focus:ring-pink/10" />
      {value && <button onClick={() => onChange('')} className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-plum-soft hover:bg-cream" aria-label="Clear search"><X className="h-3.5 w-3.5" /></button>}
    </label>
  )
}

/** The row of search and filters that sits on top of a table. */
export function FilterBar({ search, onSearch, placeholder, children }: { search: string; onSearch: (v: string) => void; placeholder?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
      <SearchInput value={search} onChange={onSearch} placeholder={placeholder} />
      {children}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Image upload                                                        */
/* ------------------------------------------------------------------ */

/**
 * Upload box with previews. Real files are previewed from the browser only
 * (nothing is sent anywhere); "Use a sample" picks from the prototype photos.
 */
export function ImageUpload({ images, onChange, multiple = true, max = 8, hint }: {
  images: string[]
  onChange: (images: string[]) => void
  multiple?: boolean
  max?: number
  hint?: string
}) {
  const input = useRef<HTMLInputElement>(null)
  const [picking, setPicking] = useState(false)
  const [drag, setDrag] = useState(false)
  const limit = multiple ? max : 1
  const full = images.length >= limit

  const add = (urls: string[]) => onChange(multiple ? [...images, ...urls].slice(0, limit) : urls.slice(0, 1))
  const addFiles = (files: FileList | null) => {
    if (!files) return
    add(Array.from(files).filter((f) => f.type.startsWith('image/')).map((f) => URL.createObjectURL(f)))
  }

  return (
    <div>
      <div className={`grid gap-3 ${multiple ? 'grid-cols-3 sm:grid-cols-5' : 'grid-cols-[112px_1fr]'}`}>
        {images.map((src, i) => (
          <div key={src + i} className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-cream">
            <img src={src} alt="" className="h-full w-full object-cover" />
            {multiple && i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-pink px-1.5 py-0.5 text-[10px] font-extrabold text-white">COVER</span>}
            <button onClick={() => onChange(images.filter((_, j) => j !== i))} className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-white/90 shadow-sm transition-opacity duration-150 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100" aria-label="Remove image"><X className="h-3.5 w-3.5" /></button>
          </div>
        ))}
        {(!full || !multiple) && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files) }}
            className={`grid place-items-center rounded-xl border-2 border-dashed text-purple transition-colors duration-150 hover:bg-lavender/10 ${drag ? 'border-pink bg-blush-soft' : 'border-lavender'} ${multiple ? 'aspect-square' : 'min-h-[112px]'}`}
          >
            <span className="flex flex-col items-center gap-1 px-2 text-center text-xs font-bold"><ImagePlus className="h-5 w-5" />{multiple ? 'Upload' : images.length ? 'Replace image' : 'Upload image'}<span className="hidden font-semibold text-plum-soft sm:block">or drop here</span></span>
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" multiple={multiple} hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-plum-soft">
        <span>{hint ?? 'JPG or PNG, square, at least 1000 × 1000 px.'}{multiple && ` ${images.length}/${limit}`}</span>
        <button type="button" onClick={() => setPicking(!picking)} className="font-bold text-purple hover:underline">{picking ? 'Hide samples' : 'Use a sample photo'}</button>
      </div>
      {picking && (
        <div className="mt-2 flex gap-2 overflow-x-auto rounded-xl bg-cream/70 p-2">
          {sampleImages.map((src) => (
            <button key={src} type="button" disabled={full && multiple} onClick={() => { add([src]); if (!multiple) setPicking(false) }} className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-line transition-transform duration-150 hover:scale-105 disabled:opacity-40" aria-label="Add sample photo">
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Small form + layout helpers                                         */
/* ------------------------------------------------------------------ */

export function ATextarea({ label, className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <label className={twMerge('block', className)}>
      {label && <span className="mb-1 block text-xs font-bold text-plum-soft">{label}</span>}
      <textarea {...rest} className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-plum outline-none placeholder:text-plum/35 focus:border-pink focus:ring-2 focus:ring-pink/10" />
    </label>
  )
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="tablist" className="-mx-4 mb-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)} className={`flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-bold transition-colors duration-150 ${value === t.id ? 'bg-plum text-white' : 'text-plum-soft hover:bg-white'}`}>
          {t.label}{t.count !== undefined && <span className={`text-xs ${value === t.id ? 'text-white/70' : 'text-plum-soft/70'}`}>{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function StatCard({ label, value, note, tone, onClick }: { label: string; value: string; note?: string; tone?: 'alert' | 'danger'; onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag onClick={onClick} className={`min-w-0 rounded-2xl border border-line bg-white p-4 text-left ${onClick ? 'transition-colors duration-150 hover:border-plum/20' : ''}`}>
      <div className="text-xs font-bold text-plum-soft">{label}</div>
      <div className={`mt-1 font-display text-2xl font-semibold ${tone === 'danger' ? 'text-danger' : tone === 'alert' ? 'text-warning' : ''}`}>{value}</div>
      {note && <div className="mt-0.5 truncate text-xs text-plum-soft">{note}</div>}
    </Tag>
  )
}

export function EmptyState({ icon: Icon, title, children, action }: { icon: React.ComponentType<{ className?: string }>; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-blush-soft text-pink"><Icon className="h-5 w-5" /></span>
      <h3 className="mt-3 font-display text-lg font-semibold">{title}</h3>
      {children && <p className="mt-1 max-w-sm text-sm text-plum-soft">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
