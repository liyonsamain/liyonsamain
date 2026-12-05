import React, { useEffect, useMemo, useState } from 'react'
import { Archive, Boxes, PackageSearch, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { AdminShell, AdminBtn, ASelect, Modal, Panel, StatusBadge, Th, Td, Toggle } from '../shared/admin/AdminShell'
import { EmptyState, FilterBar, Pagination, TableSkeleton, usePagination } from '../shared/admin/kit'
import { costOf, LOW_STOCK_THRESHOLD, skuOf, stockStatus } from '../shared/admin/data'
import { collections, products, rs } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function Products(props: Props) {
  const { category: initialCat, state } = { ...args, ...props }
  const shop = useShop()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState(initialCat)
  const [stock, setStock] = useState('Any stock')
  const [published, setPublished] = useState<Record<string, boolean>>(() => Object.fromEntries(products.map((p) => [p.id, p.id !== 'mini-travel-pouch'])))
  const [confirm, setConfirm] = useState<string | null>(null)
  const [removed, setRemoved] = useState<string[]>([])
  const [loading, setLoading] = useState(state === 'loading')
  useEffect(() => setCat(initialCat), [initialCat])
  useEffect(() => {
    setLoading(state === 'loading')
    if (state !== 'loading') return
    const t = setTimeout(() => setLoading(false), 1200)
    return () => clearTimeout(t)
  }, [state])

  const onHand = (id: string) => shop.stock[id] ?? 0

  const list = useMemo(() => products.filter((p) =>
    !removed.includes(p.id) &&
    (cat === 'All categories' || collections.find((c) => c.id === p.collection)?.name === cat) &&
    (stock === 'Any stock' || stockStatus(shop.stock[p.id] ?? 0) === stock) &&
    (!q || `${p.name} ${skuOf(p.id)}`.toLowerCase().includes(q.toLowerCase())),
  ), [q, cat, stock, removed, shop.stock])
  const pager = usePagination(list, 10)

  const target = products.find((p) => p.id === confirm)
  const clear = () => { setQ(''); setCat('All categories'); setStock('Any stock') }

  return (
    <AdminShell active="products" title="Products" subtitle={`${products.length - removed.length} products`} actions={<>
      <AdminBtn variant="outline" onClick={() => shop.navigate('inventory')}><Boxes className="h-4 w-4" /> Inventory</AdminBtn>
      <AdminBtn onClick={() => shop.navigate('product-edit', { mode: 'add' })}><Plus className="h-4 w-4" /> Add Product</AdminBtn>
    </>}>
      <Panel pad={false}>
        <FilterBar search={q} onSearch={setQ} placeholder="Search name or SKU">
          <ASelect value={cat} onChange={(e) => setCat(e.target.value)} options={['All categories', ...collections.map((c) => c.name)]} className="w-full sm:w-44" aria-label="Category" />
          <ASelect value={stock} onChange={(e) => setStock(e.target.value)} options={['Any stock', 'In stock', 'Low stock', 'Out of stock']} className="w-full sm:w-36" aria-label="Stock level" />
        </FilterBar>
        {loading ? <TableSkeleton rows={8} cols={7} /> : list.length === 0 ? (
          <EmptyState icon={PackageSearch} title="No products match" action={<AdminBtn variant="outline" onClick={clear}>Clear filters</AdminBtn>}>Try a different name, SKU or filter.</EmptyState>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-line bg-cream/40"><tr><Th>Product</Th><Th>SKU</Th><Th>Category</Th><Th className="text-right">Selling</Th><Th className="text-right">Cost</Th><Th className="text-right">Stock</Th><Th>Published</Th><Th className="text-right">Actions</Th></tr></thead>
                <tbody>
                  {pager.slice.map((p) => {
                    const n = onHand(p.id)
                    return (
                      <tr key={p.id} className="border-b border-line last:border-0 hover:bg-cream/40">
                        <Td>
                          <div className="flex items-center gap-3">
                            <img src={p.image} alt="" className="h-10 w-10 rounded-lg object-cover" />
                            <div>
                              <button onClick={() => shop.navigate('product-edit', { mode: 'edit', id: p.id })} className="font-bold hover:text-pink">{p.name}</button>
                              <div className="mt-0.5 flex gap-1">
                                {p.isNew && <span className="rounded bg-lavender/40 px-1.5 text-[10px] font-extrabold text-purple">NEW</span>}
                                {p.badge === 'Best Seller' && <span className="rounded bg-butter/60 px-1.5 text-[10px] font-extrabold">BEST SELLER</span>}
                                {p.badge === 'Customer Favourite' && <span className="inline-flex items-center gap-0.5 rounded bg-blush/60 px-1.5 text-[10px] font-extrabold"><Star className="h-2.5 w-2.5" /> FEATURED</span>}
                              </div>
                            </div>
                          </div>
                        </Td>
                        <Td className="font-mono text-xs text-plum-soft">{skuOf(p.id)}</Td>
                        <Td>{collections.find((c) => c.id === p.collection)?.name}</Td>
                        <Td className="text-right font-bold">{rs(p.price)}</Td>
                        <Td className="text-right text-plum-soft">{rs(costOf(p.id))}</Td>
                        <Td className="text-right">
                          <button onClick={() => shop.navigate('inventory', { tab: 'adjust', id: p.id })} title="Adjust stock" className="rounded-md px-1.5 py-0.5 hover:bg-cream">
                            {n === 0 ? <StatusBadge status="Out of stock" /> : <span className={`font-bold ${n <= LOW_STOCK_THRESHOLD ? 'text-warning' : ''}`}>{n}</span>}
                          </button>
                        </Td>
                        <Td><Toggle on={published[p.id]} onChange={(v) => { setPublished({ ...published, [p.id]: v }); shop.toast(v ? `${p.name} published` : `${p.name} unpublished`) }} label={`Publish ${p.name}`} /></Td>
                        <Td className="text-right">
                          <div className="inline-flex gap-1">
                            <button onClick={() => shop.navigate('product-edit', { mode: 'edit', id: p.id })} className="grid h-8 w-8 place-items-center rounded-md text-plum-soft hover:bg-cream hover:text-plum" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                            <button onClick={() => setConfirm(p.id)} className="grid h-8 w-8 place-items-center rounded-md text-plum-soft hover:bg-[#FFF2F4] hover:text-danger" aria-label="Archive or delete"><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </Td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <Pagination {...pager} />
          </>
        )}
      </Panel>

      <Modal open={!!confirm} onClose={() => setConfirm(null)} title="Remove this product?" footer={<>
        <AdminBtn variant="ghost" onClick={() => setConfirm(null)}>Cancel</AdminBtn>
        <AdminBtn variant="outline" onClick={() => { setRemoved([...removed, confirm!]); shop.toast('Product archived'); setConfirm(null) }}><Archive className="h-4 w-4" /> Archive</AdminBtn>
        <AdminBtn variant="danger" onClick={() => { setRemoved([...removed, confirm!]); shop.toast('Product deleted'); setConfirm(null) }}>Delete permanently</AdminBtn>
      </>}>
        <p className="text-sm text-plum-soft"><b className="text-plum">{target?.name}</b> will be hidden from the store. Archiving keeps its order and sales history; deleting can’t be undone.</p>
      </Modal>
    </AdminShell>
  )
}

export const args = {
  category: 'All categories',
  state: 'ready',
}

export const argTypes = {
  category: { control: 'select', options: ['All categories', 'Hair Candy', 'Study Bunny', 'Charm World', 'Pretty Things', 'Daily Cutie', 'Giftie Corner'] },
  state: { control: 'radio', options: ['ready', 'loading'] },
}
