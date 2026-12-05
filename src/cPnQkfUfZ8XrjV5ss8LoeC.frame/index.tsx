import React, { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { AdminShell, AdminBtn, AInput, Modal, Panel, StatusBadge, Th, Td, Toggle } from '../shared/admin/AdminShell'
import { ATextarea, ConfirmDialog, EmptyState, FilterBar, ImageUpload, TableSkeleton } from '../shared/admin/kit'
import { AdminCategory, adminCategories } from '../shared/admin/data'
import { products } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>
type Draft = Omit<AdminCategory, 'order'> & { order?: number }

const blank: Draft = { id: '', name: '', description: '', image: '', active: true }
const slug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export default function Categories(props: Props) {
  const { state } = { ...args, ...props }
  const shop = useShop()
  const [rows, setRows] = useState<AdminCategory[]>(adminCategories)
  const [q, setQ] = useState('')
  const [show, setShow] = useState<'All' | 'Active' | 'Inactive'>('All')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [removing, setRemoving] = useState<AdminCategory | null>(null)
  const [loading, setLoading] = useState(state === 'loading')
  useEffect(() => {
    setLoading(state === 'loading')
    if (state !== 'loading') return
    const t = setTimeout(() => setLoading(false), 1200)
    return () => clearTimeout(t)
  }, [state])

  const sorted = useMemo(() => [...rows].sort((a, b) => a.order - b.order), [rows])
  const list = sorted.filter((c) =>
    (show === 'All' || (show === 'Active') === c.active) &&
    (!q || `${c.name} ${c.description}`.toLowerCase().includes(q.toLowerCase())),
  )
  const count = (id: string) => products.filter((p) => p.collection === id).length
  const filtering = !!q || show !== 'All'

  const move = (id: string, dir: -1 | 1) => {
    const i = sorted.findIndex((c) => c.id === id)
    const j = i + dir
    if (j < 0 || j >= sorted.length) return
    const next = [...sorted]
    ;[next[i], next[j]] = [next[j], next[i]]
    setRows(next.map((c, k) => ({ ...c, order: k + 1 })))
  }

  const save = () => {
    if (!draft) return
    const e: Record<string, string> = {}
    const name = draft.name.trim()
    if (!name) e.name = 'Give the category a name.'
    else if (rows.some((c) => c.name.toLowerCase() === name.toLowerCase() && c.id !== draft.id)) e.name = 'A category with this name already exists.'
    if (!draft.image) e.image = 'Add a category image. It is shown on the homepage and collection page.'
    setErrors(e)
    if (Object.keys(e).length) return
    if (draft.id) {
      setRows(rows.map((c) => (c.id === draft.id ? { ...c, ...draft, name } as AdminCategory : c)))
      shop.toast(`${name} updated`)
    } else {
      let id = slug(name) || 'category'
      while (rows.some((c) => c.id === id)) id += '-2'
      setRows([...rows, { ...draft, id, name, order: rows.length + 1 }])
      shop.toast(`${name} created`)
    }
    setDraft(null)
  }

  const open = (c?: AdminCategory) => { setErrors({}); setDraft(c ? { ...c } : { ...blank }) }

  return (
    <AdminShell
      active="categories"
      title="Categories"
      subtitle={`${rows.length} categories · ${rows.filter((c) => c.active).length} shown in the store`}
      actions={<AdminBtn onClick={() => open()}><Plus className="h-4 w-4" /> Add Category</AdminBtn>}
    >
      <Panel pad={false}>
        <FilterBar search={q} onSearch={setQ} placeholder="Search categories">
          <div className="flex rounded-lg border border-line bg-cream/50 p-0.5" role="group" aria-label="Show">
            {(['All', 'Active', 'Inactive'] as const).map((s) => (
              <button key={s} onClick={() => setShow(s)} aria-pressed={show === s} className={`h-9 rounded-md px-3 text-sm font-bold transition-colors duration-150 ${show === s ? 'bg-white text-plum shadow-sm' : 'text-plum-soft hover:text-plum'}`}>{s}</button>
            ))}
          </div>
        </FilterBar>

        {loading ? <TableSkeleton rows={6} cols={5} /> : list.length === 0 ? (
          <EmptyState icon={Tags} title={filtering ? 'No categories match' : 'No categories yet'} action={filtering ? <AdminBtn variant="outline" onClick={() => { setQ(''); setShow('All') }}>Clear filters</AdminBtn> : <AdminBtn onClick={() => open()}><Plus className="h-4 w-4" /> Add Category</AdminBtn>}>
            {filtering ? 'Try a different search or filter.' : 'Categories group products into collections on the store.'}
          </EmptyState>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="border-b border-line bg-cream/40"><tr><Th className="w-20">Order</Th><Th>Category</Th><Th className="text-right">Products</Th><Th>Status</Th><Th>Show in store</Th><Th className="text-right">Actions</Th></tr></thead>
                <tbody>
                  {list.map((c) => {
                    const i = sorted.indexOf(c)
                    return (
                      <tr key={c.id} className="border-b border-line last:border-0 hover:bg-cream/40">
                        <Td>
                          <div className="flex items-center gap-1">
                            <span className="w-5 text-center font-bold text-plum-soft">{c.order}</span>
                            <div className="flex flex-col">
                              <button onClick={() => move(c.id, -1)} disabled={i === 0 || filtering} className="grid h-5 w-6 place-items-center rounded hover:bg-cream disabled:opacity-25" aria-label={`Move ${c.name} up`}><ArrowUp className="h-3.5 w-3.5" /></button>
                              <button onClick={() => move(c.id, 1)} disabled={i === sorted.length - 1 || filtering} className="grid h-5 w-6 place-items-center rounded hover:bg-cream disabled:opacity-25" aria-label={`Move ${c.name} down`}><ArrowDown className="h-3.5 w-3.5" /></button>
                            </div>
                          </div>
                        </Td>
                        <Td className="whitespace-normal">
                          <div className="flex items-center gap-3">
                            <img src={c.image} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                            <div className="min-w-0">
                              <button onClick={() => open(c)} className="font-bold hover:text-pink">{c.name}</button>
                              <p className="line-clamp-1 max-w-md text-xs text-plum-soft">{c.description || '—'}</p>
                            </div>
                          </div>
                        </Td>
                        <Td className="text-right">
                          <button onClick={() => shop.navigate('products')} className="font-bold hover:text-pink">{count(c.id)}</button>
                        </Td>
                        <Td><StatusBadge status={c.active ? 'Active' : 'Inactive'} /></Td>
                        <Td><Toggle on={c.active} onChange={(v) => { setRows(rows.map((x) => (x.id === c.id ? { ...x, active: v } : x))); shop.toast(v ? `${c.name} is now visible in the store` : `${c.name} is hidden from the store`) }} label={`Show ${c.name} in store`} /></Td>
                        <Td className="text-right">
                          <div className="inline-flex gap-1">
                            <button onClick={() => open(c)} className="grid h-8 w-8 place-items-center rounded-md text-plum-soft hover:bg-cream hover:text-plum" aria-label={`Edit ${c.name}`}><Pencil className="h-4 w-4" /></button>
                            <button onClick={() => setRemoving(c)} className="grid h-8 w-8 place-items-center rounded-md text-plum-soft hover:bg-[#FFF2F4] hover:text-danger" aria-label={`Delete ${c.name}`}><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </Td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-line md:hidden">
              {list.map((c) => {
                const i = sorted.indexOf(c)
                return (
                  <li key={c.id} className="flex gap-3 p-4">
                    <img src={c.image} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <button onClick={() => open(c)} className="text-left font-bold">{c.order}. {c.name}</button>
                        <Toggle on={c.active} onChange={(v) => setRows(rows.map((x) => (x.id === c.id ? { ...x, active: v } : x)))} label={`Show ${c.name} in store`} />
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-plum-soft">{c.description}</p>
                      <div className="mt-2 flex items-center gap-1 text-xs">
                        <span className="mr-auto font-bold text-plum-soft">{count(c.id)} products</span>
                        <button onClick={() => move(c.id, -1)} disabled={i === 0 || filtering} className="grid h-9 w-9 place-items-center rounded-lg border border-line disabled:opacity-25" aria-label={`Move ${c.name} up`}><ArrowUp className="h-4 w-4" /></button>
                        <button onClick={() => move(c.id, 1)} disabled={i === sorted.length - 1 || filtering} className="grid h-9 w-9 place-items-center rounded-lg border border-line disabled:opacity-25" aria-label={`Move ${c.name} down`}><ArrowDown className="h-4 w-4" /></button>
                        <button onClick={() => setRemoving(c)} className="grid h-9 w-9 place-items-center rounded-lg border border-line text-danger" aria-label={`Delete ${c.name}`}><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
            {filtering && <p className="border-t border-line px-4 py-2.5 text-xs text-plum-soft">Clear the search and filter to change the display order.</p>}
          </>
        )}
      </Panel>

      <p className="mt-3 flex items-center gap-1.5 text-xs text-plum-soft"><ExternalLink className="h-3.5 w-3.5" /> Display order sets how collections appear in the store menu and on the homepage.</p>

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? `Edit ${draft.name || 'category'}` : 'Add category'}
        width="max-w-xl"
        footer={<><AdminBtn variant="ghost" onClick={() => setDraft(null)}>Cancel</AdminBtn><AdminBtn onClick={save}>{draft?.id ? 'Save changes' : 'Create category'}</AdminBtn></>}
      >
        {draft && (
          <div className="space-y-4">
            <div>
              <AInput label="Category name *" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Hair Candy" aria-invalid={!!errors.name} autoFocus />
              {errors.name && <p className="mt-1 text-xs font-bold text-danger">{errors.name}</p>}
            </div>
            <ATextarea label="Short description" rows={2} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="Shown under the name on collection cards" maxLength={120} />
            <div>
              <span className="mb-1 block text-xs font-bold text-plum-soft">Category image *</span>
              <ImageUpload images={draft.image ? [draft.image] : []} onChange={(imgs) => setDraft({ ...draft, image: imgs[0] ?? '' })} multiple={false} hint="Landscape or square, at least 1200 px wide." />
              {errors.image && <p className="mt-1 text-xs font-bold text-danger">{errors.image}</p>}
            </div>
            <div className="flex items-center justify-between rounded-xl bg-cream/70 px-4 py-3 text-sm">
              <span><b>Show in store</b><span className="block text-xs text-plum-soft">Inactive categories are hidden from menus and the homepage.</span></span>
              <Toggle on={draft.active} onChange={(v) => setDraft({ ...draft, active: v })} label="Show in store" />
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Delete this category?"
        confirmLabel="Delete category"
        onConfirm={() => { if (!removing) return; setRows(sorted.filter((c) => c.id !== removing.id).map((c, k) => ({ ...c, order: k + 1 }))); shop.toast(`${removing.name} deleted`) }}
      >
        <b className="text-plum">{removing?.name}</b> will be removed from the store.
        {removing && count(removing.id) > 0 && <> Its <b className="text-plum">{count(removing.id)} products</b> stay in your catalog but won’t belong to a category until you move them.</>}
        {' '}If you only want to hide it for now, turn off “Show in store” instead.
      </ConfirmDialog>
    </AdminShell>
  )
}

export const args = {
  state: 'ready',
}

export const argTypes = {
  state: { control: 'radio', options: ['ready', 'loading'] },
}
