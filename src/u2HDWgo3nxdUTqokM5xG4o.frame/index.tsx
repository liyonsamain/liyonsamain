import React, { useState } from 'react'
import { Heart, Minus, Plus, ShoppingBag, Truck, Gift, RotateCcw, Check } from 'lucide-react'
import { SiteShell } from '../shared/components/SiteShell'
import { ProductCard } from '../shared/components/ProductCard'
import { Accordion, Breadcrumbs, Button, PlaceholderNote, SectionHeading, Stars } from '../shared/components/ui'
import { findCollection, findProduct, products, rs, sampleReviews } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function ProductDetails(props: Props) {
  const { productId } = { ...args, ...props }
  const shop = useShop()
  const product = findProduct(productId)
  const col = findCollection(product.collection)!
  const [img, setImg] = useState(0)
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null)
  const [colour, setColour] = useState(product.colours?.[0])
  const [qty, setQty] = useState(1)
  const saved = shop.wishlist.includes(product.id)
  const off = product.original ? Math.round((1 - product.price / product.original) * 100) : 0
  const soldOut = product.stock === 0
  const low = product.stock > 0 && product.stock <= 10
  const related = products.filter((p) => p.collection === product.collection && p.id !== product.id).slice(0, 4)
  const recent = shop.recent.filter((id) => id !== product.id).slice(0, 4).map(findProduct)

  const add = () => shop.addToCart(product.id, colour, qty)

  return (
    <SiteShell>
      <div className="mx-auto max-w-[1440px] px-4 pb-28 pt-6 sm:px-6 md:pb-10 lg:px-10">
        <Breadcrumbs items={[{ label: 'Home', onClick: () => shop.navigate('home') }, { label: col.name, onClick: () => shop.navigate('collection', { id: col.id }) }, { label: product.name }]} />

        <div className="mt-6 grid gap-8 md:grid-cols-2 lg:gap-14">
          {/* Gallery */}
          <div className="min-w-0">
            <div
              className="relative aspect-square cursor-zoom-in overflow-hidden rounded-[28px] bg-blush-soft"
              onMouseMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect()
                setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 })
              }}
              onMouseLeave={() => setZoom(null)}
            >
              <img
                src={product.gallery[img]}
                alt={product.name}
                className="h-full w-full object-cover transition-transform duration-200 ease-out"
                style={{ transform: zoom ? 'scale(1.8)' : 'scale(1)', transformOrigin: zoom ? `${zoom.x}% ${zoom.y}%` : 'center' }}
              />
              {off > 0 && <span className="absolute left-4 top-4 rounded-full bg-pink px-3 py-1.5 text-sm font-extrabold text-white">−{off}%</span>}
              <span className="absolute bottom-4 right-4 hidden rounded-full bg-white/90 px-3 py-1 text-xs font-bold md:block">Hover to zoom</span>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-3">
              {product.gallery.map((src, i) => (
                <button key={i} onClick={() => setImg(i)} aria-label={`View image ${i + 1}`} className={`aspect-square overflow-hidden rounded-2xl border-[3px] transition-[border-color] duration-150 ${img === i ? 'border-pink' : 'border-transparent hover:border-blush'}`}>
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
              <div className="grid aspect-square place-items-center rounded-2xl bg-lavender/30 text-center text-xs font-bold text-purple">+ 2 more<br />photos</div>
            </div>
          </div>

          {/* Buy box */}
          <div className="min-w-0 md:pt-2">
            <button onClick={() => shop.navigate('collection', { id: col.id })} className="text-sm font-bold text-purple hover:underline">{col.name}</button>
            <h1 className="mt-1 font-display text-3xl font-semibold leading-tight sm:text-[44px]">{product.name}</h1>
            <div className="mt-3 flex items-center gap-2 text-sm">
              <Stars value={product.rating} /> <span className="font-bold">{product.rating}</span> <span className="text-plum-soft">· {product.reviews} reviews</span>
            </div>
            <div className="mt-5 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-extrabold text-pink">{rs(product.price)}</span>
              {product.original && (
                <>
                  <span className="text-lg text-plum-soft line-through">{rs(product.original)}</span>
                  <span className="rounded-full bg-butter px-2.5 py-1 text-xs font-extrabold">Save {rs(product.original - product.price)}</span>
                </>
              )}
            </div>
            <p className={`mt-3 inline-flex items-center gap-1.5 text-sm font-bold ${soldOut ? 'text-danger' : low ? 'text-warning' : 'text-success'}`}>
              <span className={`h-2 w-2 rounded-full ${soldOut ? 'bg-danger' : low ? 'bg-warning' : 'bg-success'}`} />
              {soldOut ? 'Out of stock' : low ? `Only ${product.stock} left` : 'In stock'}
            </p>
            <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-plum-soft">{product.blurb}</p>

            {product.colours && (
              <div className="mt-6">
                <p className="text-sm font-bold">Colour: <span className="font-semibold text-plum-soft">{colour}</span></p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.colours.map((c) => (
                    <button key={c} onClick={() => setColour(c)} className={`h-10 rounded-full border-2 px-4 text-sm font-bold transition-[border-color,background-color] duration-150 ${colour === c ? 'border-pink bg-blush-soft text-pink' : 'border-line bg-white hover:border-blush'}`}>{c}</button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex h-13 items-center rounded-full border-2 border-line bg-white">
                <button onClick={() => setQty(Math.max(1, qty - 1))} className="grid h-12 w-12 place-items-center rounded-full hover:text-pink" aria-label="Decrease quantity"><Minus className="h-4 w-4" /></button>
                <span className="w-8 text-center font-extrabold tabular-nums" aria-live="polite">{qty}</span>
                <button onClick={() => setQty(Math.min(product.stock || 1, qty + 1))} className="grid h-12 w-12 place-items-center rounded-full hover:text-pink" aria-label="Increase quantity"><Plus className="h-4 w-4" /></button>
              </div>
              <Button size="lg" className="h-13 flex-1" disabled={soldOut} onClick={add}><ShoppingBag className="h-5 w-5" /> {soldOut ? 'Sold Out' : 'Add to Cart'}</Button>
              <button onClick={() => shop.toggleWishlist(product.id)} aria-pressed={saved} aria-label="Wishlist" className={`grid h-13 w-13 place-items-center rounded-full border-2 transition-colors duration-150 ${saved ? 'border-pink bg-blush-soft text-pink' : 'border-line bg-white hover:border-pink'}`}>
                <Heart className={`h-5 w-5 ${saved ? 'fill-pink' : ''}`} />
              </button>
            </div>
            <Button variant="secondary" size="lg" className="mt-3 h-13 w-full" disabled={soldOut} onClick={() => { add(); shop.navigate('checkout') }}>Buy Now</Button>

            <ul className="mt-6 grid gap-3 rounded-[24px] bg-white p-5 text-sm sm:grid-cols-3">
              <li className="flex items-start gap-2"><Truck className="mt-0.5 h-4 w-4 shrink-0 text-purple" /> Island-wide delivery</li>
              <li className="flex items-start gap-2"><Gift className="mt-0.5 h-4 w-4 shrink-0 text-purple" /> Gift-ready packaging</li>
              <li className="flex items-start gap-2"><RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-purple" /> Easy return requests</li>
            </ul>

            <div className="mt-8">
              <Accordion
                items={[
                  { q: 'Product details', a: (
                    <ul className="space-y-1.5">
                      {['Lightweight and comfortable for everyday wear', 'Designed in soft, wearable pastel shades', 'Comes individually wrapped'].map((x) => <li key={x} className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-pink" />{x}</li>)}
                      <li className="pt-2"><b className="text-plum">Size:</b> approx. 4.5 cm × 2.5 cm</li>
                      <li><b className="text-plum">Material:</b> to be confirmed with supplier</li>
                      <li><b className="text-plum">Care:</b> wipe clean with a soft dry cloth</li>
                    </ul>
                  ) },
                  { q: 'Shipping information', a: <PlaceholderNote>Delivery charges and timelines are set in store settings. Standard delivery is currently shown as Rs. 400, free over Rs. 5,000.</PlaceholderNote> },
                  { q: 'Returns policy', a: <PlaceholderNote>Return and refund terms will be added once the policy is finalised. See the Returns and Refunds page for the current draft.</PlaceholderNote> },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Reviews */}
        <section className="mt-16 grid gap-8 lg:grid-cols-[300px_1fr]">
          <div>
            <h2 className="font-display text-3xl font-semibold">Reviews</h2>
            <div className="mt-4 flex items-end gap-3">
              <span className="font-display text-6xl font-semibold">{product.rating}</span>
              <div className="pb-2"><Stars value={product.rating} size={18} /><p className="mt-1 text-sm text-plum-soft">{product.reviews} reviews</p></div>
            </div>
            <div className="mt-4 space-y-1.5">
              {[5, 4, 3, 2, 1].map((s, i) => (
                <div key={s} className="flex items-center gap-2 text-sm">
                  <span className="w-3 font-bold">{s}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-blush-soft"><div className="h-full rounded-full bg-pink" style={{ width: `${[78, 16, 4, 1, 1][i]}%` }} /></div>
                </div>
              ))}
            </div>
            <Button variant="outline" className="mt-6 w-full">Write a Review</Button>
          </div>
          <div className="space-y-6">
            <p className="text-xs font-semibold text-plum-soft">Sample reviews shown for design purposes.</p>
            {sampleReviews.slice(0, 3).map((r) => (
              <article key={r.name} className="border-b border-line pb-6">
                <div className="flex items-center justify-between gap-2"><p className="font-bold">{r.name}</p><Stars value={r.rating} /></div>
                <p className="mt-2 leading-relaxed text-plum-soft">{r.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-16">
          <SectionHeading title="Related products" />
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>

        {recent.length > 0 && (
          <section className="mt-16">
            <SectionHeading title="Recently viewed" />
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-4 sm:gap-x-5 lg:grid-cols-6">{recent.map((p) => <ProductCard key={p.id} product={p} compact />)}</div>
          </section>
        )}
      </div>

      {/* Sticky mobile add-to-cart */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-line bg-cream/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{product.name}</p>
          <p className="text-sm font-extrabold text-pink">{rs(product.price * qty)}</p>
        </div>
        <Button disabled={soldOut} onClick={add}><ShoppingBag className="h-4 w-4" /> Add to Cart</Button>
      </div>
    </SiteShell>
  )
}

export const args = {
  productId: 'pink-mini-claw-clip',
}

export const argTypes = {
  productId: { control: 'select', options: ['pink-mini-claw-clip', 'satin-scrunchie', 'mini-plush-keychain', 'heart-necklace', 'mini-travel-pouch', 'teddy-gift-box'] },
}
