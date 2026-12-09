import React, { useState } from 'react'
import { Heart, Minus, Plus, ShoppingBag, Truck, Gift, RotateCcw, Check } from 'lucide-react'
import { SiteShell } from '../shared/components/SiteShell'
import { ProductCard } from '../shared/components/ProductCard'
import { Accordion, Breadcrumbs, Button, PlaceholderNote, SectionHeading, Stars } from '../shared/components/ui'
import { findCollection, findProduct, products, rs, type Product } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function ProductDetails(props: Props) {
  const { productId } = { ...args, ...props }
  const shop = useShop()
  const product = products.find((p) => p.id === productId)
  if (!product) {
    return (
      <SiteShell>
        <div className="mx-auto max-w-lg px-4 py-24 text-center">
          <h1 className="font-display text-4xl font-semibold">This little thing has wandered off</h1>
          <p className="mt-3 text-plum-soft">The product may have sold out for good or the link may be wrong.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={() => shop.navigate('shop', { filter: 'all' })}>Shop All</Button>
            <Button size="lg" variant="outline" onClick={() => shop.navigate('search')}>Search</Button>
          </div>
        </div>
      </SiteShell>
    )
  }
  // Keyed by product so photo, colour and quantity reset when moving to another product.
  return <ProductView key={product.id} product={product} />
}

function ProductView({ product }: { product: Product }) {
  const shop = useShop()
  const col = findCollection(product.collection) ?? { id: product.collection, name: 'Shop' }
  const variantStock = (name?: string) => product.variants?.find((v) => v.name === name)?.stock ?? product.stock
  const [img, setImg] = useState(0)
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null)
  const [colour, setColour] = useState(product.colours?.find((c) => variantStock(c) > 0) ?? product.colours?.[0])
  const [qty, setQty] = useState(1)
  const saved = shop.wishlist.includes(product.id)
  const off = product.original ? Math.round((1 - product.price / product.original) * 100) : 0
  const available = variantStock(colour)
  const soldOut = available <= 0
  const low = !soldOut && available <= 10
  const related = products.filter((p) => p.collection === product.collection && p.id !== product.id).slice(0, 4)
  const recent = shop.recent.filter((id) => id !== product.id && products.some((p) => p.id === id)).slice(0, 4).map(findProduct)
  const hasReviews = product.reviews > 0

  const pickColour = (c: string) => { setColour(c); setQty((q) => Math.max(1, Math.min(q, variantStock(c)))) }
  const add = () => { if (!soldOut && qty <= available) shop.addToCart(product.id, colour, qty) }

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
              {hasReviews
                ? <><Stars value={product.rating} /> <span className="font-bold">{product.rating}</span> <span className="text-plum-soft">· {product.reviews} {product.reviews === 1 ? 'review' : 'reviews'}</span></>
                : <span className="text-plum-soft">No reviews yet</span>}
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
              {soldOut ? (product.colours && product.stock > 0 ? `${colour} is out of stock` : 'Out of stock') : low ? `Only ${available} left` : 'In stock'}
            </p>
            <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-plum-soft">{product.blurb}</p>

            {product.colours && (
              <div className="mt-6">
                <p className="text-sm font-bold">Colour: <span className="font-semibold text-plum-soft">{colour}</span></p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.colours.map((c) => {
                    const out = variantStock(c) <= 0
                    return (
                      <button key={c} onClick={() => pickColour(c)} aria-pressed={colour === c} title={out ? `${c} is sold out` : undefined} className={`h-10 rounded-full border-2 px-4 text-sm font-bold transition-[border-color,background-color] duration-150 ${colour === c ? 'border-pink bg-blush-soft text-pink' : 'border-line bg-white hover:border-blush'} ${out ? 'text-plum-soft line-through decoration-2' : ''}`}>{c}</button>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex h-13 items-center rounded-full border-2 border-line bg-white">
                <button onClick={() => setQty(Math.max(1, qty - 1))} className="grid h-12 w-12 place-items-center rounded-full hover:text-pink" aria-label="Decrease quantity"><Minus className="h-4 w-4" /></button>
                <span className="w-8 text-center font-extrabold tabular-nums" aria-live="polite">{qty}</span>
                <button onClick={() => setQty(Math.min(Math.max(1, available), qty + 1))} disabled={qty >= available} className="grid h-12 w-12 place-items-center rounded-full hover:text-pink disabled:opacity-35" aria-label="Increase quantity"><Plus className="h-4 w-4" /></button>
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
                    <div className="space-y-3">
                      {(product.description || product.blurb).split(/\n{2,}/).map((para) => <p key={para}>{para}</p>)}
                      <ul className="space-y-1.5">
                        <li className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-pink" /><span><b className="text-plum">Type:</b> {product.type}</span></li>
                        {product.colours && <li className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-pink" /><span><b className="text-plum">Options:</b> {product.colours.join(', ')}</span></li>}
                        {product.sku && <li className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-pink" /><span><b className="text-plum">SKU:</b> {product.sku}</span></li>}
                      </ul>
                    </div>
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
              <span className="font-display text-6xl font-semibold">{hasReviews ? product.rating : '–'}</span>
              <div className="pb-2"><Stars value={product.rating} size={18} /><p className="mt-1 text-sm text-plum-soft">{hasReviews ? `${product.reviews} ${product.reviews === 1 ? 'review' : 'reviews'}` : 'No reviews yet'}</p></div>
            </div>
            <Button variant="outline" className="mt-6 w-full" onClick={() => shop.toast('Reviews open soon: you’ll be able to review items from your orders ♡')}>Write a Review</Button>
          </div>
          <div className="space-y-6">
            {hasReviews ? (
              <p className="text-sm text-plum-soft">Verified reviews from customers who bought this will appear here.</p>
            ) : (
              <div className="rounded-[24px] bg-white p-8 text-center">
                <p className="font-display text-xl font-semibold">No reviews yet</p>
                <p className="mt-1 text-sm text-plum-soft">Bought this little thing? You’ll be able to review it from your order history.</p>
              </div>
            )}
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
