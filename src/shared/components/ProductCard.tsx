import React from 'react'
import { Heart, Plus } from 'lucide-react'
import { Product, rs } from '../data/catalog'
import { useShop } from '../store'

const BADGE_TONE: Record<string, string> = {
  New: 'bg-white text-purple',
  'Best Seller': 'bg-butter text-plum',
  Trending: 'bg-mint text-plum',
  'Customer Favourite': 'bg-lavender text-plum',
  Sale: 'bg-pink text-white',
}

export function ProductCard({ product, compact }: { product: Product; compact?: boolean }) {
  const shop = useShop()
  const saved = shop.wishlist.includes(product.id)
  const off = product.original ? Math.round((1 - product.price / product.original) * 100) : 0
  const soldOut = product.stock === 0
  const open = () => shop.navigate('product', { id: product.id })
  return (
    <article className="group flex min-w-0 flex-col">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-blush-soft">
        <button onClick={open} className="block h-full w-full" aria-label={product.name}>
          <img src={product.image} alt="" className={`h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] ${soldOut ? 'opacity-60' : ''}`} />
        </button>
        <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
          {off > 0 && <span className="rounded-full bg-pink px-2.5 py-1 text-[11px] font-extrabold text-white">−{off}%</span>}
          {product.badge && product.badge !== 'Sale' && (
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${BADGE_TONE[product.badge]}`}>{product.badge === 'New' ? 'New Arrival' : product.badge}</span>
          )}
          {soldOut && <span className="rounded-full bg-plum px-2.5 py-1 text-[11px] font-extrabold text-white">Sold out</span>}
        </div>
        <button
          onClick={() => shop.toggleWishlist(product.id)}
          aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
          aria-pressed={saved}
          className="absolute right-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-plum shadow-sm transition-transform duration-150 ease-out active:scale-90"
        >
          <Heart className={`h-[18px] w-[18px] ${saved ? 'fill-pink text-pink' : ''}`} />
        </button>
        {!soldOut && (
          <button
            onClick={() => shop.addToCart(product.id, product.colours?.[0])}
            className="absolute inset-x-2.5 bottom-2.5 hidden h-10 items-center justify-center gap-1.5 rounded-full bg-white/95 text-sm font-bold text-plum opacity-0 shadow-sm transition-[opacity,transform,background-color,color] duration-200 ease-out group-hover:opacity-100 hover:bg-pink hover:text-white md:flex md:translate-y-1 md:group-hover:translate-y-0"
          >
            <Plus className="h-4 w-4" /> Quick Add
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <button onClick={open} className={`text-left font-bold leading-snug text-plum hover:text-pink ${compact ? 'text-sm' : 'text-[15px]'}`}>{product.name}</button>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-extrabold text-pink">{rs(product.price)}</span>
            {product.original && <span className="text-sm text-plum-soft line-through">{rs(product.original)}</span>}
          </div>
          {!soldOut && (
            <button onClick={() => shop.addToCart(product.id, product.colours?.[0])} aria-label={`Quick add ${product.name}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blush-soft text-pink transition-colors duration-150 hover:bg-pink hover:text-white md:hidden">
              <Plus className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
