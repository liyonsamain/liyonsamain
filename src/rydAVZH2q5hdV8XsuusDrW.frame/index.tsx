import React, { useEffect, useMemo, useState } from 'react'
import { Check, CornerDownRight, EyeOff, MessageSquareReply, Star, Trash2 } from 'lucide-react'
import { AdminShell, AdminBtn, ASelect, Panel, StatusBadge } from '../shared/admin/AdminShell'
import { ATextarea, ConfirmDialog, EmptyState, FilterBar, Pagination, Skeleton, Tabs, usePagination } from '../shared/admin/kit'
import { Review, ReviewStatus } from '../shared/admin/data'
import { findProduct } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>
type Filter = 'All' | ReviewStatus

function Stars({ n, size = 'h-4 w-4' }: { n: number; size?: string }) {
  return (
    <span className="inline-flex" aria-label={`${n} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`${size} ${i <= n ? 'fill-butter text-[#E0B400]' : 'text-plum/15'}`} />)}
    </span>
  )
}

export default function Reviews(props: Props) {
  const { status: initialStatus, state } = { ...args, ...props }
  const shop = useShop()
  const [filter, setFilter] = useState<Filter>(initialStatus as Filter)
  const [q, setQ] = useState('')
  const [rating, setRating] = useState('Any rating')
  const [product, setProduct] = useState('All products')
  const [selected, setSelected] = useState<string[]>([])
  const [replying, setReplying] = useState<string | null>(null)
  const [reply, setReply] = useState('')
  const [removing, setRemoving] = useState<Review | null>(null)
  const [loading, setLoading] = useState(state === 'loading')
  useEffect(() => setFilter(initialStatus as Filter), [initialStatus])
  useEffect(() => {
    setLoading(state === 'loading')
    if (state !== 'loading') return
    const t = setTimeout(() => setLoading(false), 1200)
    return () => clearTimeout(t)
  }, [state])

  const list = useMemo(() => shop.reviews.filter((r) =>
    (filter === 'All' || r.status === filter) &&
    (rating === 'Any rating' || (rating === '1–2 stars' ? r.rating <= 2 : r.rating === Number(rating[0]))) &&
    (product === 'All products' || findProduct(r.product).name === product) &&
    (!q || `${r.name} ${r.text} ${findProduct(r.product).name}`.toLowerCase().includes(q.toLowerCase())),
  ), [shop.reviews, filter, rating, product, q])
  const pager = usePagination(list, 8)
  useEffect(() => setSelected((s) => s.filter((id) => list.some((r) => r.id === id))), [list])

  const published = shop.reviews.filter((r) => r.status === 'Published')
  const avg = published.length ? published.reduce((t, r) => t + r.rating, 0) / published.length : 0
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, count: published.filter((r) => r.rating === n).length }))
  const count = (f: Filter) => (f === 'All' ? shop.reviews.length : shop.reviews.filter((r) => r.status === f).length)
  const reviewed = Array.from(new Set(shop.reviews.map((r) => r.product))).map((id) => findProduct(id).name).sort()

  const setAll = (next: Review[]) => shop.update({ reviews: next })
  const setStatus = (ids: string[], status: ReviewStatus) => {
    setAll(shop.reviews.map((r) => (ids.includes(r.id) ? { ...r, status } : r)))
    setSelected([])
    shop.toast(`${ids.length === 1 ? 'Review' : `${ids.length} reviews`} ${status === 'Published' ? 'published' : status === 'Hidden' ? 'hidden' : 'moved to pending'}`)
  }
  const saveReply = (id: string) => {
    setAll(shop.reviews.map((r) => (r.id === id ? { ...r, reply: reply.trim() || undefined } : r)))
    setReplying(null)
    shop.toast(reply.trim() ? 'Reply saved' : 'Reply removed')
  }
  const pageIds = pager.slice.map((r) => r.id)
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.includes(id))

  return (
    <AdminShell active="reviews" title="Reviews" subtitle="Check reviews before they appear on product pages">
      <div className="mb-5 grid gap-3 md:grid-cols-[1fr_1.4fr_1fr]">
        <div className="rounded-2xl border border-line bg-white p-4">
          <div className="text-xs font-bold text-plum-soft">Average rating (published)</div>
          <div className="mt-1 flex items-center gap-2"><span className="font-display text-3xl font-semibold">{avg ? avg.toFixed(1) : '—'}</span><Stars n={Math.round(avg)} /></div>
          <div className="text-xs text-plum-soft">{published.length} published reviews</div>
        </div>
        <div className="rounded-2xl border border-line bg-white p-4">
          <ul className="space-y-1">
            {dist.map(({ n, count: c }) => (
              <li key={n}>
                <button onClick={() => { setRating(n <= 2 ? '1–2 stars' : `${n} stars`); setFilter('Published') }} className="flex w-full items-center gap-2 text-xs hover:text-pink">
                  <span className="w-8 font-bold">{n} ★</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-plum/10"><span className="block h-full rounded-full bg-[#E0B400]" style={{ width: `${published.length ? (c / published.length) * 100 : 0}%` }} /></span>
                  <span className="w-5 text-right text-plum-soft">{c}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <button onClick={() => setFilter('Pending')} className="rounded-2xl border border-butter bg-[#FFFBE6] p-4 text-left transition-colors duration-150 hover:border-warning">
          <div className="text-xs font-bold text-[#7A5A00]">Waiting for you</div>
          <div className="mt-1 font-display text-3xl font-semibold text-warning">{count('Pending')}</div>
          <div className="text-xs text-[#7A5A00]">Pending reviews aren’t shown in the store yet</div>
        </button>
      </div>

      <Tabs<Filter> value={filter} onChange={setFilter} tabs={(['Pending', 'Published', 'Hidden', 'All'] as Filter[]).map((f) => ({ id: f, label: f, count: count(f) }))} />

      <Panel pad={false}>
        <FilterBar search={q} onSearch={setQ} placeholder="Search reviewer, text, product">
          <ASelect value={rating} onChange={(e) => setRating(e.target.value)} options={['Any rating', '5 stars', '4 stars', '3 stars', '1–2 stars']} className="w-full sm:w-36" aria-label="Rating" />
          <ASelect value={product} onChange={(e) => setProduct(e.target.value)} options={['All products', ...reviewed]} className="w-full sm:w-52" aria-label="Product" />
        </FilterBar>

        {list.length > 0 && !loading && (
          <div className="flex flex-wrap items-center gap-3 border-b border-line bg-cream/40 px-4 py-2.5 text-sm">
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={allOnPage} onChange={(e) => setSelected(e.target.checked ? Array.from(new Set([...selected, ...pageIds])) : selected.filter((id) => !pageIds.includes(id)))} className="h-4 w-4 accent-pink" /> Select page</label>
            {selected.length > 0 && <>
              <span className="text-plum-soft">{selected.length} selected</span>
              <AdminBtn className="h-8" onClick={() => setStatus(selected, 'Published')}><Check className="h-4 w-4" /> Publish</AdminBtn>
              <AdminBtn variant="outline" className="h-8" onClick={() => setStatus(selected, 'Hidden')}><EyeOff className="h-4 w-4" /> Hide</AdminBtn>
            </>}
          </div>
        )}

        {loading ? (
          <div className="divide-y divide-line">{Array.from({ length: 4 }, (_, i) => <div key={i} className="space-y-2 p-5"><Skeleton className="h-4 w-40" /><Skeleton className="h-3.5 w-full" /><Skeleton className="h-3.5 w-2/3" /></div>)}</div>
        ) : list.length === 0 ? (
          <EmptyState icon={Star} title={filter === 'Pending' && !q && rating === 'Any rating' && product === 'All products' ? 'All caught up ♡' : 'No reviews match'} action={filter !== 'Pending' || q || rating !== 'Any rating' || product !== 'All products' ? <AdminBtn variant="outline" onClick={() => { setQ(''); setRating('Any rating'); setProduct('All products'); setFilter('All') }}>Clear filters</AdminBtn> : undefined}>
            {filter === 'Pending' ? 'There are no reviews waiting to be checked.' : 'Try a different search or filter.'}
          </EmptyState>
        ) : (
          <>
            <ul className="divide-y divide-line">
              {pager.slice.map((r) => {
                const p = findProduct(r.product)
                return (
                  <li key={r.id} className={`flex gap-3 p-4 sm:p-5 ${selected.includes(r.id) ? 'bg-blush-soft/30' : ''}`}>
                    <input type="checkbox" checked={selected.includes(r.id)} onChange={(e) => setSelected(e.target.checked ? [...selected, r.id] : selected.filter((x) => x !== r.id))} className="mt-1 h-4 w-4 shrink-0 accent-pink" aria-label={`Select review by ${r.name}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Stars n={r.rating} />
                        <b className="text-sm">{r.name}</b>
                        <span className="text-xs text-plum-soft">{r.date}</span>
                        {r.order && <button onClick={() => shop.navigate('order', { id: r.order })} className="text-xs font-bold text-purple hover:underline">Order {r.order}</button>}
                        <span className="ml-auto"><StatusBadge status={r.status} /></span>
                      </div>
                      <button onClick={() => shop.navigate('product-edit', { mode: 'edit', id: p.id })} className="mt-2 inline-flex items-center gap-2 rounded-lg bg-cream/70 py-1 pl-1 pr-2.5 text-xs font-bold hover:bg-cream">
                        <img src={p.image} alt="" className="h-6 w-6 rounded-md object-cover" />{p.name}
                      </button>
                      <p className="mt-2 text-sm leading-relaxed">{r.text}</p>

                      {r.reply && replying !== r.id && (
                        <div className="mt-3 flex gap-2 rounded-xl border-l-4 border-pink bg-blush-soft/40 p-3 text-sm">
                          <CornerDownRight className="mt-0.5 h-4 w-4 shrink-0 text-pink" />
                          <div><b className="text-xs text-pink-deep">LIYONSA replied</b><p>{r.reply}</p></div>
                        </div>
                      )}
                      {replying === r.id && (
                        <div className="mt-3">
                          <ATextarea rows={2} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Thank them, or explain what you’ll do. Shown publicly under the review." maxLength={400} aria-label="Reply" autoFocus />
                          <div className="mt-2 flex justify-end gap-2">
                            <AdminBtn variant="ghost" className="h-8" onClick={() => setReplying(null)}>Cancel</AdminBtn>
                            <AdminBtn className="h-8" onClick={() => saveReply(r.id)}>Save reply</AdminBtn>
                          </div>
                        </div>
                      )}

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {r.status !== 'Published' && <AdminBtn className="h-8" onClick={() => setStatus([r.id], 'Published')}><Check className="h-4 w-4" /> Publish</AdminBtn>}
                        {r.status !== 'Hidden' && <AdminBtn variant="outline" className="h-8" onClick={() => setStatus([r.id], 'Hidden')}><EyeOff className="h-4 w-4" /> Hide</AdminBtn>}
                        {replying !== r.id && <AdminBtn variant="ghost" className="h-8" onClick={() => { setReplying(r.id); setReply(r.reply ?? '') }}><MessageSquareReply className="h-4 w-4" /> {r.reply ? 'Edit reply' : 'Reply'}</AdminBtn>}
                        <AdminBtn variant="ghost" className="h-8 hover:text-danger" onClick={() => setRemoving(r)}><Trash2 className="h-4 w-4" /> Delete</AdminBtn>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
            <Pagination {...pager} />
          </>
        )}
      </Panel>
      <p className="mt-3 text-xs text-plum-soft">Hide reviews that are spam or abusive. Keep honest negative reviews published: they build trust, and a kind reply goes a long way.</p>

      <ConfirmDialog open={!!removing} onClose={() => setRemoving(null)} title="Delete this review?" confirmLabel="Delete review" onConfirm={() => { if (!removing) return; setAll(shop.reviews.filter((r) => r.id !== removing.id)); shop.toast('Review deleted') }}>
        The review by <b className="text-plum">{removing?.name}</b> will be removed permanently. To take it off the store but keep a record, hide it instead.
      </ConfirmDialog>
    </AdminShell>
  )
}

export const args = {
  status: 'Pending',
  state: 'ready',
}

export const argTypes = {
  status: { control: 'radio', options: ['Pending', 'Published', 'Hidden', 'All'] },
  state: { control: 'radio', options: ['ready', 'loading'] },
}
