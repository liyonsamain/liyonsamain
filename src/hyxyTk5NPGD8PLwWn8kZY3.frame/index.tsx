import React, { useState } from 'react'
import { ArrowLeft, Plus, Trash2, GripVertical } from 'lucide-react'
import { AdminShell, AdminBtn, AInput, ASelect, Panel, Toggle } from '../shared/admin/AdminShell'
import { ImageUpload } from '../shared/admin/kit'
import { costOf, LOW_STOCK_THRESHOLD, skuOf, variantStock } from '../shared/admin/data'
import { collections, findProduct, rs } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function ProductEditor(props: Props) {
  const { mode, productId } = { ...args, ...props }
  const shop = useShop()
  const editing = mode === 'edit'
  const p = findProduct(productId)
  const [name, setName] = useState(editing ? p.name : '')
  const [price, setPrice] = useState(editing ? String(p.price) : '')
  const [cost, setCost] = useState(editing ? String(costOf(p.id)) : '')
  const [images, setImages] = useState<string[]>(editing ? p.gallery : [])
  const onHand = shop.stock[p.id] ?? p.stock
  const [variants, setVariants] = useState(editing
    ? (p.colours?.length ? variantStock(p.colours, onHand) : [{ name: 'Default', stock: onHand }]).map((v, i) => ({ ...v, sku: `${skuOf(p.id)}-${i + 1}` }))
    : [{ name: 'Default', sku: '', stock: 0 }])
  const [flags, setFlags] = useState({ featured: editing && p.badge === 'Customer Favourite', isNew: editing && !!p.isNew, best: editing && p.badge === 'Best Seller' })
  const [status, setStatus] = useState(editing ? 'Published' : 'Draft')
  const [error, setError] = useState('')
  const margin = Number(price) && Number(cost) ? Math.round(((Number(price) - Number(cost)) / Number(price)) * 100) : null

  const save = () => {
    if (!name.trim() || !Number(price)) { setError('Product name and selling price are required.'); return }
    setError('')
    const total = variants.reduce((s, v) => s + v.stock, 0)
    if (editing && total !== onHand) shop.adjustStock({ product: p.id, type: 'Adjustment', qty: total - onHand, ref: 'Product editor' })
    shop.toast(editing ? 'Product saved' : 'Product created')
    shop.navigate('products')
  }

  return (
    <AdminShell
      active="products"
      title={editing ? `Edit: ${p.name}` : 'Add Product'}
      subtitle={editing ? `SKU ${skuOf(p.id)}` : 'Fill in the details and save as draft or publish.'}
      actions={<><AdminBtn variant="ghost" onClick={() => shop.navigate('products')}><ArrowLeft className="h-4 w-4" /> Products</AdminBtn><AdminBtn variant="outline" onClick={() => { setStatus('Draft'); shop.toast('Saved as draft') }}>Save Draft</AdminBtn><AdminBtn onClick={save}>Save Product</AdminBtn></>}
    >
      {error && <div className="mb-4 rounded-xl border border-[#FFD0D8] bg-[#FFF2F4] px-4 py-3 text-sm font-bold text-danger" role="alert">{error}</div>}
      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Panel title="Basic information">
            <div className="grid gap-4 sm:grid-cols-2">
              <AInput label="Product name *" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ribbon Hair Bow" className="sm:col-span-2" />
              <AInput label="SKU" defaultValue={editing ? skuOf(p.id) : ''} placeholder="HC-0000" />
              <ASelect label="Category" defaultValue={editing ? collections.find((c) => c.id === p.collection)?.name : 'Hair Candy'} options={collections.map((c) => c.name)} />
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-bold text-plum-soft">Description</span>
                <textarea rows={4} defaultValue={editing ? p.blurb : ''} className="w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-pink" />
              </label>
            </div>
          </Panel>

          <Panel title="Product images" action={<span className="text-xs text-plum-soft">First image is the cover</span>}>
            <ImageUpload images={images} onChange={setImages} max={8} />
          </Panel>

          <Panel title="Variants & stock" action={<AdminBtn variant="ghost" onClick={() => setVariants([...variants, { name: '', sku: '', stock: 0 }])}><Plus className="h-4 w-4" /> Add variant</AdminBtn>}>
            <div className="space-y-2">
              <div className="hidden grid-cols-[20px_1fr_1fr_100px_32px] gap-2 px-1 text-xs font-bold text-plum-soft sm:grid"><span /><span>Variant (e.g. colour)</span><span>SKU</span><span>Stock</span><span /></div>
              {variants.map((v, i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr] items-center gap-2 sm:grid-cols-[20px_1fr_1fr_100px_32px]">
                  <GripVertical className="hidden h-4 w-4 text-plum-soft sm:block" />
                  <input value={v.name} onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder="Blush" className="h-10 rounded-lg border border-line px-3 text-sm outline-none focus:border-pink" />
                  <input value={v.sku} onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, sku: e.target.value } : x)))} placeholder="SKU" className="h-10 rounded-lg border border-line px-3 font-mono text-xs outline-none focus:border-pink" />
                  <input type="number" value={v.stock} onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, stock: Number(e.target.value) } : x)))} className="h-10 rounded-lg border border-line px-3 text-sm outline-none focus:border-pink" />
                  <button onClick={() => setVariants(variants.filter((_, j) => j !== i))} disabled={variants.length === 1} className="grid h-8 w-8 place-items-center rounded-md text-plum-soft hover:text-danger disabled:opacity-30" aria-label="Remove variant"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
              <AInput label="Total stock quantity" value={variants.reduce((s, v) => s + v.stock, 0)} readOnly />
              <AInput label="Low-stock threshold" type="number" defaultValue={LOW_STOCK_THRESHOLD} />
            </div>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Status">
            <ASelect value={status} onChange={(e) => setStatus(e.target.value)} options={['Published', 'Draft', 'Archived']} />
            <div className="mt-4 space-y-3">
              {([['featured', 'Featured product'], ['isNew', 'New arrival'], ['best', 'Best seller']] as const).map(([k, l]) => (
                <div key={k} className="flex items-center justify-between text-sm font-bold">{l}<Toggle on={flags[k]} onChange={(v) => setFlags({ ...flags, [k]: v })} label={l} /></div>
              ))}
            </div>
          </Panel>
          <Panel title="Pricing">
            <div className="space-y-4">
              <AInput label="Selling price (Rs.) *" type="number" value={price} onChange={(e) => setPrice(e.target.value)} />
              <AInput label="Original price (Rs.)" type="number" defaultValue={editing ? p.original ?? '' : ''} placeholder="Shown crossed out when on sale" />
              <AInput label="Cost price (Rs.)" type="number" value={cost} onChange={(e) => setCost(e.target.value)} />
              <div className="rounded-xl bg-cream/70 p-3 text-sm">
                <div className="flex justify-between"><span className="text-plum-soft">Profit per unit</span><b>{Number(price) && Number(cost) ? rs(Number(price) - Number(cost)) : '—'}</b></div>
                <div className="mt-1 flex justify-between"><span className="text-plum-soft">Margin</span><b className={margin !== null && margin < 30 ? 'text-warning' : 'text-success'}>{margin !== null ? `${margin}%` : '—'}</b></div>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </AdminShell>
  )
}

export const args = {
  mode: 'edit',
  productId: 'ribbon-hair-bow',
}

export const argTypes = {
  mode: { control: 'radio', options: ['add', 'edit'] },
  productId: { control: 'select', options: ['ribbon-hair-bow', 'satin-scrunchie', 'mini-plush-keychain', 'quilted-makeup-pouch'] },
}
