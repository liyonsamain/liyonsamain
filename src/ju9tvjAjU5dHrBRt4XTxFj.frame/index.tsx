import React, { useEffect, useMemo, useState } from 'react'
import { Clock, Search as SearchIcon, TrendingUp, X, ArrowUpRight, SearchX } from 'lucide-react'
import { SiteShell } from '../shared/components/SiteShell'
import { ProductCard } from '../shared/components/ProductCard'
import { collections, products, rs } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function Search(props: Props) {
  const { query: initial } = { ...args, ...props }
  const shop = useShop()
  const [q, setQ] = useState(initial)
  const [recent, setRecent] = useState(['scrunchie', 'bunny notebook', 'bow earrings'])
  useEffect(() => setQ(initial), [initial])

  const term = q.trim().toLowerCase()
  const results = useMemo(() => {
    if (!term) return []
    const words = term.split(/\s+/).map((w) => w.replace(/s$/, '')).filter((w) => !['cute', 'little', 'lovely', 'kawaii'].includes(w))
    if (!words.length) return products
    return products.filter((p) => {
      const hay = `${p.name} ${p.collection.replace('-', ' ')} ${p.type} ${p.colours?.join(' ') ?? ''} ${p.blurb}`.toLowerCase()
      return words.every((w) => hay.includes(w))
    })
  }, [term])
  const suggestions = results.slice(0, 5)

  const run = (s: string) => {
    setQ(s)
    if (s.trim()) setRecent((r) => [s, ...r.filter((x) => x !== s)].slice(0, 5))
  }

  return (
    <SiteShell>
      <div className="border-b border-line bg-blush-soft">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
          <h1 className="text-center font-display text-3xl font-semibold sm:text-4xl">What are you looking for?</h1>
          <div className="relative mt-6">
            <SearchIcon className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-plum-soft" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && run(q)}
              placeholder="Search hair clips, charms, stationery…"
              className="h-14 w-full rounded-full border-2 border-white bg-white pl-13 pr-12 text-[16px] text-plum shadow-soft outline-none placeholder:text-plum/40 focus:border-pink"
              aria-label="Search products"
            />
            {q && <button onClick={() => setQ('')} className="absolute right-4 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full hover:bg-blush-soft" aria-label="Clear search"><X className="h-4 w-4" /></button>}

            {term && suggestions.length > 0 && (
              <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-[24px] bg-white p-2 shadow-soft">
                {suggestions.map((p) => (
                  <button key={p.id} onClick={() => shop.navigate('product', { id: p.id })} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-cream">
                    <img src={p.image} alt="" className="h-12 w-12 rounded-xl object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold"><Highlight text={p.name} term={term} /></span>
                      <span className="text-sm text-plum-soft">{collections.find((c) => c.id === p.collection)?.name}</span>
                    </span>
                    <span className="text-sm font-extrabold text-pink">{rs(p.price)}</span>
                  </button>
                ))}
                <button onClick={() => run(q)} className="mt-1 w-full rounded-2xl px-3 py-2.5 text-left text-sm font-bold text-purple hover:bg-cream">See all {results.length} results for “{q}”</button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
        {!term ? (
          <div className="mx-auto grid max-w-3xl gap-10 sm:grid-cols-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-plum-soft"><Clock className="h-4 w-4" /> Recent searches</h2>
              <ul className="mt-3">
                {recent.map((r) => (
                  <li key={r} className="flex items-center justify-between border-b border-line">
                    <button onClick={() => run(r)} className="flex-1 py-3 text-left font-semibold hover:text-pink">{r}</button>
                    <button onClick={() => setRecent(recent.filter((x) => x !== r))} className="p-2 text-plum-soft hover:text-danger" aria-label={`Remove ${r}`}><X className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-plum-soft"><TrendingUp className="h-4 w-4" /> Popular searches</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {POPULAR.map((s) => <button key={s} onClick={() => run(s)} className="rounded-full bg-white px-4 py-2 text-sm font-bold hover:bg-blush-soft hover:text-pink">{s}</button>)}
              </div>
            </div>
            <div className="sm:col-span-2">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-plum-soft">Trending now</h2>
              <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4 sm:gap-x-5">
                {products.filter((p) => p.badge === 'Trending' || p.badge === 'Best Seller').slice(0, 4).map((p) => <ProductCard key={p.id} product={p} compact />)}
              </div>
            </div>
          </div>
        ) : results.length === 0 ? (
          <div className="mx-auto max-w-2xl text-center">
            <SearchX className="mx-auto h-14 w-14 text-lavender" />
            <h2 className="mt-4 font-display text-3xl font-semibold">No results for “{q}”</h2>
            <p className="mt-2 text-plum-soft">Check the spelling, or explore one of our collections instead.</p>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {collections.map((c) => (
                <button key={c.id} onClick={() => shop.navigate('collection', { id: c.id })} className={`group flex items-center gap-3 rounded-2xl p-2 pr-3 text-left ${c.tint}`}>
                  <img src={c.image} alt="" className="h-12 w-12 rounded-xl object-cover" />
                  <span className="flex-1 text-sm font-bold">{c.name}</span>
                  <ArrowUpRight className="h-4 w-4 opacity-60" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <p className="mb-6 text-plum-soft"><b className="text-plum">{results.length}</b> results for “{q}”</p>
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
              {results.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </>
        )}
      </div>
    </SiteShell>
  )
}

export const args = {
  query: '',
}

export const argTypes = {
  query: { control: 'text' },
}

const POPULAR = ['Hair clips', 'Phone charms', 'Cute stationery', 'Pink accessories', 'Gift sets']

function Highlight({ text, term }: { text: string; term: string }) {
  const i = text.toLowerCase().indexOf(term)
  if (i < 0) return <>{text}</>
  return <>{text.slice(0, i)}<mark className="rounded bg-butter/70 text-plum">{text.slice(i, i + term.length)}</mark>{text.slice(i + term.length)}</>
}
