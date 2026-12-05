import React, { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, SlidersHorizontal, X, PackageSearch } from 'lucide-react'
import { collections, CollectionId, Product, products as ALL } from '../data/catalog'
import { ProductCard } from './ProductCard'
import { Button } from './ui'

const PRICE = [
  { id: 'u500', label: 'Under Rs. 500', test: (n: number) => n < 500 },
  { id: '500', label: 'Rs. 500–1,000', test: (n: number) => n >= 500 && n < 1000 },
  { id: '1000', label: 'Rs. 1,000–1,500', test: (n: number) => n >= 1000 && n < 1500 },
  { id: '1500', label: 'Rs. 1,500–2,000', test: (n: number) => n >= 1500 && n <= 2000 },
]
const TYPES = ['Accessories', 'Stationery', 'Jewellery', 'Gifts', 'Everyday Essentials']
const SORTS = ['Featured', 'Newest', 'Price: Low to High', 'Price: High to Low', 'Best Rated']

export type BrowserFilters = { cats: string[]; prices: string[]; stock: string[]; types: string[]; flags: string[] }

export function ProductBrowser({ lockCollection, initialFlags = [], loading }: { lockCollection?: CollectionId; initialFlags?: string[]; loading?: boolean }) {
  const [f, setF] = useState<BrowserFilters>({ cats: [], prices: [], stock: [], types: [], flags: initialFlags })
  const [sort, setSort] = useState('Featured')
  const [drawer, setDrawer] = useState(false)
  const [page, setPage] = useState(1)

  const list = useMemo(() => {
    let r = ALL.filter((p) => (lockCollection ? p.collection === lockCollection : true))
    if (f.cats.length) r = r.filter((p) => f.cats.includes(p.collection))
    if (f.prices.length) r = r.filter((p) => PRICE.some((pr) => f.prices.includes(pr.id) && pr.test(p.price)))
    if (f.stock.length) r = r.filter((p) => (f.stock.includes('in') && p.stock > 0) || (f.stock.includes('out') && p.stock === 0))
    if (f.types.length) r = r.filter((p) => f.types.includes(p.type))
    if (f.flags.includes('new')) r = r.filter((p) => p.isNew)
    if (f.flags.includes('best')) r = r.filter((p) => p.badge === 'Best Seller' || p.badge === 'Customer Favourite' || p.badge === 'Trending')
    if (f.flags.includes('sale')) r = r.filter((p) => !!p.original)
    const s = [...r]
    if (sort === 'Price: Low to High') s.sort((a, b) => a.price - b.price)
    if (sort === 'Price: High to Low') s.sort((a, b) => b.price - a.price)
    if (sort === 'Newest') s.sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew))
    if (sort === 'Best Rated') s.sort((a, b) => b.rating - a.rating)
    return s
  }, [f, sort, lockCollection])

  const active = f.cats.length + f.prices.length + f.stock.length + f.types.length + f.flags.length
  const clear = () => setF({ cats: [], prices: [], stock: [], types: [], flags: [] })
  const toggle = (k: keyof BrowserFilters, v: string) => {
    setPage(1)
    setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }))
  }
  const perPage = 12
  const pages = Math.max(1, Math.ceil(list.length / perPage))
  const shown = list.slice((page - 1) * perPage, page * perPage)

  const panel = (
    <Filters f={f} toggle={toggle} clear={clear} active={active} hideCategory={!!lockCollection} />
  )

  return (
    <div className="grid gap-8 lg:grid-cols-[240px_1fr] xl:gap-12">
      <aside className="hidden lg:block">
        <div className="sticky top-24">{panel}</div>
      </aside>

      <div className="min-w-0">
        <div className="mb-6 flex items-center justify-between gap-3">
          <p className="text-sm text-plum-soft"><b className="text-plum">{list.length}</b> {list.length === 1 ? 'product' : 'products'}</p>
          <div className="flex items-center gap-2">
            <button onClick={() => setDrawer(true)} className="inline-flex h-10 items-center gap-2 rounded-full border-2 border-line bg-white px-4 text-sm font-bold lg:hidden">
              <SlidersHorizontal className="h-4 w-4" /> Filter {active > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-pink px-1 text-[11px] text-white">{active}</span>}
            </button>
            <label className="relative">
              <span className="sr-only">Sort by</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)} className="h-10 appearance-none rounded-full border-2 border-line bg-white pl-4 pr-9 text-sm font-bold text-plum outline-none focus:border-pink">
                {SORTS.map((s) => <option key={s}>{s}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2" />
            </label>
          </div>
        </div>

        {active > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            {[...f.cats.map((c) => ['cats', c, collections.find((x) => x.id === c)?.name]), ...f.prices.map((c) => ['prices', c, PRICE.find((x) => x.id === c)?.label]), ...f.stock.map((c) => ['stock', c, c === 'in' ? 'In Stock' : 'Out of Stock']), ...f.types.map((c) => ['types', c, c]), ...f.flags.map((c) => ['flags', c, FLAG_LABEL[c]])].map(([k, v, l]) => (
              <button key={`${k}${v}`} onClick={() => toggle(k as keyof BrowserFilters, v as string)} className="inline-flex items-center gap-1 rounded-full bg-blush-soft px-3 py-1.5 text-xs font-bold text-plum hover:bg-blush">
                {l} <X className="h-3.5 w-3.5" />
              </button>
            ))}
            <button onClick={clear} className="text-xs font-bold text-purple underline-offset-2 hover:underline">Clear all</button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-[4/5] rounded-[var(--radius-card)] bg-blush-soft" />
                <div className="mt-3 h-4 w-3/4 rounded-full bg-blush-soft" />
                <div className="mt-2 h-4 w-1/3 rounded-full bg-blush-soft" />
              </div>
            ))}
          </div>
        ) : shown.length === 0 ? (
          <div className="rounded-[28px] bg-white px-6 py-16 text-center">
            <PackageSearch className="mx-auto h-12 w-12 text-lavender" />
            <h3 className="mt-4 font-display text-2xl font-semibold">No little things match… yet</h3>
            <p className="mt-2 text-plum-soft">Try removing a filter or two.</p>
            <Button className="mt-6" onClick={clear}>Clear Filters</Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">
            {shown.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}

        {pages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-2">
            {Array.from({ length: pages }).map((_, i) => (
              <button key={i} onClick={() => setPage(i + 1)} className={`h-10 w-10 rounded-full text-sm font-bold ${page === i + 1 ? 'bg-pink text-white' : 'bg-white text-plum hover:bg-blush-soft'}`}>{i + 1}</button>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {drawer && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-plum/30 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => setDrawer(false)} />
            <motion.div
              className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85%] flex-col rounded-t-[28px] bg-cream lg:hidden"
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
            >
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h3 className="font-display text-xl font-semibold">Filters</h3>
                <button onClick={() => setDrawer(false)} className="grid h-9 w-9 place-items-center rounded-full bg-white" aria-label="Close filters"><X className="h-4 w-4" /></button>
              </div>
              <div className="overflow-y-auto px-5 py-4">{panel}</div>
              <div className="grid grid-cols-2 gap-2 border-t border-line p-4">
                <Button variant="outline" onClick={clear}>Clear</Button>
                <Button onClick={() => setDrawer(false)}>Show {list.length}</Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

const FLAG_LABEL: Record<string, string> = { new: 'New Arrivals', best: 'Best Sellers', sale: 'On Sale' }

function Filters({ f, toggle, clear, active, hideCategory }: { f: BrowserFilters; toggle: (k: keyof BrowserFilters, v: string) => void; clear: () => void; active: number; hideCategory?: boolean }) {
  return (
    <div className="space-y-6">
      <div className="hidden items-center justify-between lg:flex">
        <h3 className="font-display text-lg font-semibold">Filters</h3>
        {active > 0 && <button onClick={clear} className="text-sm font-bold text-purple hover:underline">Clear Filters</button>}
      </div>
      {!hideCategory && (
        <Group title="Category">
          {collections.map((c) => <Check key={c.id} label={c.name} on={f.cats.includes(c.id)} onClick={() => toggle('cats', c.id)} />)}
        </Group>
      )}
      <Group title="Price Range">
        {PRICE.map((p) => <Check key={p.id} label={p.label} on={f.prices.includes(p.id)} onClick={() => toggle('prices', p.id)} />)}
      </Group>
      <Group title="Availability">
        <Check label="In Stock" on={f.stock.includes('in')} onClick={() => toggle('stock', 'in')} />
        <Check label="Out of Stock" on={f.stock.includes('out')} onClick={() => toggle('stock', 'out')} />
      </Group>
      <Group title="Product Type">
        {TYPES.map((t) => <Check key={t} label={t} on={f.types.includes(t)} onClick={() => toggle('types', t)} />)}
      </Group>
      <Group title="Highlights">
        <div className="flex flex-wrap gap-2">
          {Object.entries(FLAG_LABEL).map(([k, l]) => (
            <button key={k} onClick={() => toggle('flags', k)} className={`rounded-full px-3 py-1.5 text-sm font-bold transition-colors duration-150 ${f.flags.includes(k) ? 'bg-purple text-white' : 'bg-white text-plum hover:bg-lavender/40'}`}>{l}</button>
          ))}
        </div>
      </Group>
    </div>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line pt-5 first:border-t-0 first:pt-0 lg:first:border-t lg:first:pt-5">
      <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-plum-soft">{title}</h4>
      <div className="space-y-2">{children}</div>
    </div>
  )
}

function Check({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} role="checkbox" aria-checked={on} className="flex w-full items-center gap-2.5 text-left text-[15px] text-plum hover:text-pink">
      <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition-colors duration-150 ${on ? 'border-pink bg-pink' : 'border-plum/20 bg-white'}`}>
        {on && <svg viewBox="0 0 12 12" className="h-3 w-3 text-white"><path d="M2.5 6.5l2.2 2L9.5 3.5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>}
      </span>
      {label}
    </button>
  )
}

export type { Product }
