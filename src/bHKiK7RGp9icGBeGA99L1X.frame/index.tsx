import React, { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, Copy, Download, Eye, EyeOff, Mail, Megaphone, Pencil, Plus, Trash2, X } from 'lucide-react'
import { AdminShell, AdminBtn, AInput, ASelect, Modal, Panel, StatusBadge, Th, Td, Toggle } from '../shared/admin/AdminShell'
import { ATextarea, ConfirmDialog, EmptyState, FilterBar, ImageUpload, Pagination, StatCard, Tabs, usePagination } from '../shared/admin/kit'
import { Banner, LINK_OPTIONS, SiteContent } from '../shared/admin/content'
import { collections, findProduct, products, rs } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>
type Tab = 'homepage' | 'collections' | 'newsletter'

export default function WebsiteContent(props: Props) {
  const { tab: initialTab } = { ...args, ...props }
  const shop = useShop()
  const [tab, setTab] = useState<Tab>(initialTab as Tab)
  const [draft, setDraft] = useState<SiteContent>(shop.content)
  const [errors, setErrors] = useState<string[]>([])
  useEffect(() => setTab(initialTab as Tab), [initialTab])
  const dirty = JSON.stringify(draft) !== JSON.stringify(shop.content)

  const patch = <K extends keyof SiteContent>(k: K, v: SiteContent[K]) => setDraft((d) => ({ ...d, [k]: v }))

  const publish = () => {
    const e: string[] = []
    if (!draft.hero.headline.trim()) e.push('Hero: add a headline.')
    if (draft.hero.headline.length > 60) e.push('Hero: keep the headline to 60 characters so it fits on phones.')
    if (!draft.hero.image) e.push('Hero: add an image.')
    if (draft.announcement.show && !draft.announcement.text.trim()) e.push('Announcement bar: add text, or switch the bar off.')
    if (!draft.banners.some((b) => b.active)) e.push('Promotional banners: switch on at least one banner.')
    if (draft.featured.length < 3) e.push('Featured collections: show at least 3.')
    if (draft.newArrivals.length < 4) e.push('New Arrivals: pick at least 4 products.')
    if (draft.bestSellers.length < 4) e.push('Best Sellers: pick at least 4 products.')
    setErrors(e)
    if (e.length) return
    shop.update({ content: draft })
    shop.toast('Homepage updated ♡')
  }

  return (
    <AdminShell
      active="content"
      title="Website Content"
      subtitle="What customers see on the homepage"
      actions={tab !== 'newsletter' ? <>
        <AdminBtn variant="ghost" disabled={!dirty} onClick={() => { setDraft(shop.content); setErrors([]) }}>Discard</AdminBtn>
        <AdminBtn disabled={!dirty} onClick={publish}>Publish changes</AdminBtn>
      </> : undefined}
    >
      <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: 'homepage', label: 'Homepage' }, { id: 'collections', label: 'Collections & products' }, { id: 'newsletter', label: 'Newsletter subscribers', count: shop.subscribers.filter((s) => s.status === 'Subscribed').length }]} />

      {dirty && tab !== 'newsletter' && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-butter bg-[#FFFBE6] px-4 py-2.5 text-sm font-bold text-[#7A5A00]" role="status">
          You have unpublished changes. Customers still see the current version.
        </div>
      )}
      {errors.length > 0 && (
        <div className="mb-4 rounded-xl border border-[#FFD0D8] bg-[#FFF2F4] px-4 py-3 text-sm text-danger" role="alert">
          <b>Fix these before publishing:</b>
          <ul className="mt-1 list-disc pl-5">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}

      {tab === 'homepage' && <HomepageTab draft={draft} patch={patch} />}
      {tab === 'collections' && <CollectionsTab draft={draft} patch={patch} />}
      {tab === 'newsletter' && <NewsletterTab />}
    </AdminShell>
  )
}

type Patch = <K extends keyof SiteContent>(k: K, v: SiteContent[K]) => void

function Count({ n, max }: { n: number; max: number }) {
  return <span className={`text-xs ${n > max ? 'font-bold text-danger' : 'text-plum-soft'}`}>{n}/{max}</span>
}

/* ------------------------------------------------------------------ */
/* Homepage: announcement, hero, banners                               */
/* ------------------------------------------------------------------ */

function HomepageTab({ draft, patch }: { draft: SiteContent; patch: Patch }) {
  const [editing, setEditing] = useState<Banner | null>(null)
  const [removing, setRemoving] = useState<Banner | null>(null)
  const [bannerError, setBannerError] = useState('')
  const { hero, announcement: a } = draft
  const lines = hero.headline.split('. ')

  const saveBanner = () => {
    if (!editing) return
    if (!editing.headline.trim()) return setBannerError('Add a headline.')
    if (!editing.button.trim()) return setBannerError('Add the button text.')
    if (!editing.image) return setBannerError('Add an image.')
    const exists = draft.banners.some((b) => b.id === editing.id)
    patch('banners', exists ? draft.banners.map((b) => (b.id === editing.id ? editing : b)) : [...draft.banners, editing])
    setEditing(null)
  }
  const moveBanner = (i: number, dir: -1 | 1) => {
    const next = [...draft.banners]
    ;[next[i], next[i + dir]] = [next[i + dir], next[i]]
    patch('banners', next)
  }

  return (
    <div className="space-y-5">
      <Panel title="Announcement bar" action={<Toggle on={a.show} onChange={(v) => patch('announcement', { ...a, show: v })} label="Show announcement bar" />}>
        <div className={`grid gap-4 sm:grid-cols-2 ${a.show ? '' : 'opacity-50'}`}>
          <div>
            <AInput label="Message" value={a.text} maxLength={60} onChange={(e) => patch('announcement', { ...a, text: e.target.value })} disabled={!a.show} />
            <div className="mt-1 text-right"><Count n={a.text.length} max={60} /></div>
          </div>
          <div>
            <AInput label="Extra text (desktop only)" value={a.extra} maxLength={80} onChange={(e) => patch('announcement', { ...a, extra: e.target.value })} disabled={!a.show} placeholder="e.g. Use code CUTE10" />
            <div className="mt-1 text-right"><Count n={a.extra.length} max={80} /></div>
          </div>
        </div>
        {a.show && <div className="mt-3 rounded-lg bg-pink px-4 py-2 text-center text-xs font-bold text-white">{a.text || '…'}{a.extra && <span className="hidden font-semibold sm:inline"> · {a.extra}</span>}</div>}
      </Panel>

      <div className="grid gap-5 xl:grid-cols-[1fr_1.1fr]">
        <Panel title="Hero banner">
          <div className="space-y-4">
            <div>
              <AInput label="Headline *" value={hero.headline} onChange={(e) => patch('hero', { ...hero, headline: e.target.value })} />
              <div className="mt-1 flex justify-between gap-2 text-xs text-plum-soft"><span>Tip: the sentence after the first full stop shows in pink.</span><Count n={hero.headline.length} max={60} /></div>
            </div>
            <div>
              <ATextarea label="Supporting text" rows={3} maxLength={200} value={hero.text} onChange={(e) => patch('hero', { ...hero, text: e.target.value })} />
              <div className="mt-1 text-right"><Count n={hero.text.length} max={200} /></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <AInput label="Main button" value={hero.primary} maxLength={24} onChange={(e) => patch('hero', { ...hero, primary: e.target.value })} />
              <AInput label="Second button" value={hero.secondary} maxLength={24} onChange={(e) => patch('hero', { ...hero, secondary: e.target.value })} />
            </div>
            <div>
              <span className="mb-1 block text-xs font-bold text-plum-soft">Hero image *</span>
              <ImageUpload images={hero.image ? [hero.image] : []} onChange={(imgs) => patch('hero', { ...hero, image: imgs[0] ?? '' })} multiple={false} hint="Portrait 4:5, at least 1200 × 1500 px." />
            </div>
          </div>
        </Panel>

        <Panel title="Preview" action={<span className="inline-flex items-center gap-1 text-xs text-plum-soft"><Eye className="h-3.5 w-3.5" /> Draft</span>}>
          <div className="overflow-hidden rounded-2xl bg-cream">
            <div className="grid items-center gap-4 p-5 sm:grid-cols-[1.1fr_1fr] sm:p-7">
              <div className="order-2 sm:order-1">
                <h3 className="font-display text-3xl font-semibold leading-[1.05]">
                  {lines.map((l, i) => <span key={i} className={i === 1 ? 'block text-pink' : 'block'}>{l}{i < lines.length - 1 ? '.' : ''}</span>)}
                </h3>
                <p className="mt-3 text-sm text-plum-soft">{hero.text}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {hero.primary && <span className="inline-flex h-9 items-center gap-1 rounded-full bg-pink px-4 text-xs font-bold text-white">{hero.primary} <ArrowRight className="h-3 w-3" /></span>}
                  {hero.secondary && <span className="inline-flex h-9 items-center rounded-full border-2 border-plum/15 px-4 text-xs font-bold">{hero.secondary}</span>}
                </div>
              </div>
              <div className="order-1 mx-auto w-40 sm:order-2 sm:w-full">
                {hero.image
                  ? <img src={hero.image} alt="" className="aspect-[4/5] w-full rounded-t-full rounded-b-3xl border-4 border-white object-cover shadow-soft" />
                  : <div className="grid aspect-[4/5] place-items-center rounded-t-full rounded-b-3xl border-2 border-dashed border-lavender text-xs text-plum-soft">No image</div>}
              </div>
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="Promotional banners" action={<AdminBtn variant="ghost" onClick={() => { setBannerError(''); setEditing({ id: `b${Date.now()}`, headline: '', text: '', button: 'Shop now', link: 'Shop All', image: '', active: true }) }}><Plus className="h-4 w-4" /> Add banner</AdminBtn>}>
        <p className="-mt-1 mb-4 text-sm text-plum-soft">The first active banner shows on the homepage. Keep a few ready and switch them on for each campaign.</p>
        {draft.banners.length === 0 ? <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-plum-soft">No banners yet.</p> : (
          <ul className="space-y-3">
            {draft.banners.map((b, i) => {
              const live = b.active && draft.banners.findIndex((x) => x.active) === i
              return (
                <li key={b.id} className={`flex flex-col gap-3 rounded-2xl border p-3 sm:flex-row sm:items-center ${live ? 'border-pink/40 bg-blush-soft/30' : 'border-line'}`}>
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <img src={b.image} alt="" className="h-16 w-24 shrink-0 rounded-xl object-cover" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2"><b className="truncate">{b.headline}</b>{live && <span className="rounded-full bg-pink px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">On homepage</span>}</div>
                      <p className="truncate text-xs text-plum-soft">{b.text}</p>
                      <p className="text-xs text-plum-soft">Button: <b className="text-plum">{b.button}</b> → {b.link}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 self-end sm:self-auto">
                    <button onClick={() => moveBanner(i, -1)} disabled={i === 0} className="grid h-8 w-8 place-items-center rounded-md hover:bg-cream disabled:opacity-25" aria-label="Move up"><ArrowUp className="h-4 w-4" /></button>
                    <button onClick={() => moveBanner(i, 1)} disabled={i === draft.banners.length - 1} className="grid h-8 w-8 place-items-center rounded-md hover:bg-cream disabled:opacity-25" aria-label="Move down"><ArrowDown className="h-4 w-4" /></button>
                    <Toggle on={b.active} onChange={(v) => patch('banners', draft.banners.map((x) => (x.id === b.id ? { ...x, active: v } : x)))} label={`Show ${b.headline}`} />
                    <button onClick={() => { setBannerError(''); setEditing({ ...b }) }} className="grid h-8 w-8 place-items-center rounded-md text-plum-soft hover:bg-cream hover:text-plum" aria-label={`Edit ${b.headline}`}><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => setRemoving(b)} className="grid h-8 w-8 place-items-center rounded-md text-plum-soft hover:bg-[#FFF2F4] hover:text-danger" aria-label={`Delete ${b.headline}`}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing && draft.banners.some((b) => b.id === editing.id) ? 'Edit banner' : 'Add banner'} width="max-w-2xl" footer={<><AdminBtn variant="ghost" onClick={() => setEditing(null)}>Cancel</AdminBtn><AdminBtn onClick={saveBanner}>Save banner</AdminBtn></>}>
        {editing && (
          <div className="space-y-4">
            <AInput label="Headline *" value={editing.headline} maxLength={50} onChange={(e) => setEditing({ ...editing, headline: e.target.value })} placeholder="e.g. Your Daily Dose of Cute ♡" />
            <ATextarea label="Supporting text" rows={2} maxLength={120} value={editing.text} onChange={(e) => setEditing({ ...editing, text: e.target.value })} />
            <div className="grid gap-4 sm:grid-cols-2">
              <AInput label="Button text *" value={editing.button} maxLength={24} onChange={(e) => setEditing({ ...editing, button: e.target.value })} />
              <ASelect label="Button goes to" value={editing.link} onChange={(e) => setEditing({ ...editing, link: e.target.value })} options={LINK_OPTIONS} />
            </div>
            <div>
              <span className="mb-1 block text-xs font-bold text-plum-soft">Image *</span>
              <ImageUpload images={editing.image ? [editing.image] : []} onChange={(imgs) => setEditing({ ...editing, image: imgs[0] ?? '' })} multiple={false} hint="Landscape, at least 1200 × 900 px." />
            </div>
            <div className="overflow-hidden rounded-2xl bg-pink sm:grid sm:grid-cols-[1.3fr_1fr]">
              <div className="p-5 text-white"><b className="font-display text-xl">{editing.headline || 'Headline'}</b><p className="mt-1 text-sm text-white/90">{editing.text}</p><span className="mt-3 inline-flex h-8 items-center rounded-full bg-cream px-4 text-xs font-bold text-pink">{editing.button || 'Button'}</span></div>
              {editing.image && <img src={editing.image} alt="" className="h-32 w-full object-cover sm:h-full" />}
            </div>
            {bannerError && <p className="rounded-lg bg-[#FFF2F4] px-3 py-2 text-sm font-bold text-danger" role="alert">{bannerError}</p>}
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!removing} onClose={() => setRemoving(null)} title="Delete this banner?" confirmLabel="Delete banner" onConfirm={() => removing && patch('banners', draft.banners.filter((b) => b.id !== removing.id))}>
        <b className="text-plum">{removing?.headline}</b> will be removed when you publish. To keep it for later, switch it off instead.
      </ConfirmDialog>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Collections & product lists                                         */
/* ------------------------------------------------------------------ */

function CollectionsTab({ draft, patch }: { draft: SiteContent; patch: Patch }) {
  const shop = useShop()
  const hidden = collections.filter((c) => !draft.featured.includes(c.id))
  const move = (list: string[], i: number, dir: -1 | 1) => { const n = [...list]; [n[i], n[i + dir]] = [n[i + dir], n[i]]; return n }

  return (
    <div className="space-y-5">
      <Panel title="Featured collections" action={<span className="text-xs text-plum-soft">“Shop by Collection” on the homepage</span>}>
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {draft.featured.map((id, i) => {
            const c = collections.find((x) => x.id === id)!
            return (
              <li key={id} className="flex items-center gap-3 rounded-xl border border-line p-2.5">
                <span className="w-4 text-center text-sm font-bold text-plum-soft">{i + 1}</span>
                <img src={c.image} alt="" className="h-11 w-11 rounded-lg object-cover" />
                <span className="min-w-0 flex-1 truncate text-sm font-bold">{c.name}</span>
                <button onClick={() => patch('featured', move(draft.featured, i, -1))} disabled={i === 0} className="grid h-8 w-7 place-items-center rounded-md hover:bg-cream disabled:opacity-25" aria-label={`Move ${c.name} earlier`}><ArrowUp className="h-4 w-4" /></button>
                <button onClick={() => patch('featured', move(draft.featured, i, 1))} disabled={i === draft.featured.length - 1} className="grid h-8 w-7 place-items-center rounded-md hover:bg-cream disabled:opacity-25" aria-label={`Move ${c.name} later`}><ArrowDown className="h-4 w-4" /></button>
                <button onClick={() => patch('featured', draft.featured.filter((x) => x !== id))} className="grid h-8 w-7 place-items-center rounded-md text-plum-soft hover:bg-cream hover:text-plum" aria-label={`Hide ${c.name} from homepage`}><EyeOff className="h-4 w-4" /></button>
              </li>
            )
          })}
        </ol>
        {hidden.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm">
            <span className="text-plum-soft">Hidden:</span>
            {hidden.map((c) => <button key={c.id} onClick={() => patch('featured', [...draft.featured, c.id])} className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1 font-bold hover:border-pink"><Plus className="h-3.5 w-3.5" />{c.name}</button>)}
          </div>
        )}
        <p className="mt-3 text-xs text-plum-soft">The collection menu order is set in <button onClick={() => shop.navigate('categories')} className="font-bold text-purple hover:underline">Categories</button>.</p>
      </Panel>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="New Arrivals" action={<span className="text-xs text-plum-soft">4–8 products</span>}>
          <ProductPicker value={draft.newArrivals} onChange={(v) => patch('newArrivals', v)} />
        </Panel>
        <Panel title="Best Sellers" action={<span className="text-xs text-plum-soft">4–8 products</span>}>
          <ProductPicker value={draft.bestSellers} onChange={(v) => patch('bestSellers', v)} />
        </Panel>
      </div>
    </div>
  )
}

function ProductPicker({ value, onChange, max = 8 }: { value: string[]; onChange: (ids: string[]) => void; max?: number }) {
  const shop = useShop()
  const rest = products.filter((p) => !value.includes(p.id))
  const move = (i: number, dir: -1 | 1) => { const n = [...value]; [n[i], n[i + dir]] = [n[i + dir], n[i]]; onChange(n) }
  return (
    <div>
      <ol className="space-y-2">
        {value.map((id, i) => {
          const p = findProduct(id)
          const out = (shop.stock[id] ?? 0) <= 0
          return (
            <li key={id} className="flex items-center gap-2.5 rounded-xl border border-line p-2">
              <span className="w-4 text-center text-xs font-bold text-plum-soft">{i + 1}</span>
              <img src={p.image} alt="" className="h-10 w-10 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold">{p.name}</div>
                <div className="text-xs text-plum-soft">{rs(p.price)}{out && <span className="ml-1.5 font-bold text-danger">· Out of stock</span>}</div>
              </div>
              <button onClick={() => move(i, -1)} disabled={i === 0} className="grid h-8 w-7 place-items-center rounded-md hover:bg-cream disabled:opacity-25" aria-label={`Move ${p.name} up`}><ArrowUp className="h-4 w-4" /></button>
              <button onClick={() => move(i, 1)} disabled={i === value.length - 1} className="grid h-8 w-7 place-items-center rounded-md hover:bg-cream disabled:opacity-25" aria-label={`Move ${p.name} down`}><ArrowDown className="h-4 w-4" /></button>
              <button onClick={() => onChange(value.filter((x) => x !== id))} className="grid h-8 w-7 place-items-center rounded-md text-plum-soft hover:bg-[#FFF2F4] hover:text-danger" aria-label={`Remove ${p.name}`}><X className="h-4 w-4" /></button>
            </li>
          )
        })}
      </ol>
      <div className="mt-3 flex items-center gap-2">
        <ASelect value="Add a product…" disabled={value.length >= max} onChange={(e) => { const p = rest.find((x) => x.name === e.target.value); if (p) onChange([...value, p.id]) }} options={['Add a product…', ...rest.map((p) => p.name)]} className="flex-1" aria-label="Add a product" />
        <span className={`text-xs font-bold ${value.length < 4 ? 'text-danger' : 'text-plum-soft'}`}>{value.length}/{max}</span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Newsletter                                                          */
/* ------------------------------------------------------------------ */

function NewsletterTab() {
  const shop = useShop()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('All statuses')
  const [source, setSource] = useState('All sources')
  const [removing, setRemoving] = useState<string | null>(null)
  const list = useMemo(() => shop.subscribers.filter((s) =>
    (status === 'All statuses' || s.status === status) && (source === 'All sources' || s.source === source) && (!q || s.email.toLowerCase().includes(q.toLowerCase())),
  ), [shop.subscribers, q, status, source])
  const pager = usePagination(list, 10)
  const active = shop.subscribers.filter((s) => s.status === 'Subscribed')
  const sources = Array.from(new Set(shop.subscribers.map((s) => s.source)))
  const recent = active.filter((s) => /(May|Jun) 2025$/.test(s.date)).length

  const exportCsv = () => {
    const rows = [['Email', 'Subscribed on', 'Source'], ...active.map((s) => [s.email, s.date, s.source])]
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n')], { type: 'text/csv' }))
    a.download = 'liyonsa-newsletter-subscribers.csv'
    a.click()
    URL.revokeObjectURL(a.href)
    shop.toast(`Exported ${active.length} subscribers`)
  }
  const copyAll = () => { navigator.clipboard?.writeText(active.map((s) => s.email).join(', ')).catch(() => {}); shop.toast(`${active.length} emails copied`) }
  const setSub = (email: string, st: 'Subscribed' | 'Unsubscribed') => { shop.update({ subscribers: shop.subscribers.map((s) => (s.email === email ? { ...s, status: st } : s)) }); shop.toast(st === 'Unsubscribed' ? `${email} unsubscribed` : `${email} re-subscribed`) }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Subscribers" value={String(active.length)} note={`${shop.subscribers.length - active.length} unsubscribed`} />
        <StatCard label="Joined May–June" value={String(recent)} note="From homepage, footer & checkout" />
        <div className="col-span-2 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-white p-4 lg:col-span-1">
          <AdminBtn variant="outline" onClick={copyAll} disabled={!active.length}><Copy className="h-4 w-4" /> Copy emails</AdminBtn>
          <AdminBtn variant="outline" onClick={exportCsv} disabled={!active.length}><Download className="h-4 w-4" /> Export CSV</AdminBtn>
        </div>
      </div>

      <Panel pad={false}>
        <FilterBar search={q} onSearch={setQ} placeholder="Search email">
          <ASelect value={status} onChange={(e) => setStatus(e.target.value)} options={['All statuses', 'Subscribed', 'Unsubscribed']} className="w-full sm:w-40" aria-label="Status" />
          <ASelect value={source} onChange={(e) => setSource(e.target.value)} options={['All sources', ...sources]} className="w-full sm:w-40" aria-label="Source" />
        </FilterBar>
        {list.length === 0 ? <EmptyState icon={Mail} title="No subscribers match">Try a different search or filter.</EmptyState> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-line bg-cream/40"><tr><Th>Email</Th><Th>Subscribed on</Th><Th>Source</Th><Th>Status</Th><Th className="text-right"><span className="sr-only">Actions</span></Th></tr></thead>
                <tbody>
                  {pager.slice.map((s) => (
                    <tr key={s.email} className="border-b border-line last:border-0 hover:bg-cream/40">
                      <Td className="font-bold">{s.email}</Td>
                      <Td className="text-plum-soft">{s.date}</Td>
                      <Td className="text-plum-soft">{s.source}</Td>
                      <Td><StatusBadge status={s.status === 'Subscribed' ? 'Active' : 'Inactive'} /></Td>
                      <Td className="text-right">
                        <div className="inline-flex gap-1">
                          {s.status === 'Subscribed'
                            ? <AdminBtn variant="ghost" className="h-8" onClick={() => setSub(s.email, 'Unsubscribed')}>Unsubscribe</AdminBtn>
                            : <AdminBtn variant="ghost" className="h-8" onClick={() => setSub(s.email, 'Subscribed')}>Re-subscribe</AdminBtn>}
                          <button onClick={() => setRemoving(s.email)} className="grid h-8 w-8 place-items-center rounded-md text-plum-soft hover:bg-[#FFF2F4] hover:text-danger" aria-label={`Delete ${s.email}`}><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination {...pager} />
          </>
        )}
      </Panel>
      <p className="flex items-start gap-1.5 text-xs text-plum-soft"><Megaphone className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Only email people who subscribed, and honour unsubscribes straight away. Sending newsletters needs an email service, which this prototype doesn’t include.</p>

      <ConfirmDialog open={!!removing} onClose={() => setRemoving(null)} title="Delete this subscriber?" confirmLabel="Delete" onConfirm={() => { if (!removing) return; shop.update({ subscribers: shop.subscribers.filter((s) => s.email !== removing) }); shop.toast('Subscriber deleted') }}>
        <b className="text-plum">{removing}</b> will be removed completely, for example if they asked you to delete their data. To stop emailing them but keep a record, unsubscribe them instead.
      </ConfirmDialog>
    </div>
  )
}

export const args = {
  tab: 'homepage',
}

export const argTypes = {
  tab: { control: 'radio', options: ['homepage', 'collections', 'newsletter'] },
}
