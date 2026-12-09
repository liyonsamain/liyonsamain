import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Heart, ShoppingBag, X } from 'lucide-react'
import { SiteShell } from '../shared/components/SiteShell'
import { Breadcrumbs, Button, HeartGlyph, Sparkle } from '../shared/components/ui'
import { findProduct, products, rs } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function Wishlist(props: Props) {
  const { state } = { ...args, ...props }
  const shop = useShop()
  // Skip products that are no longer in the shop (unpublished or removed).
  const items = state === 'empty' ? [] : shop.wishlist.filter((id) => products.some((p) => p.id === id)).map(findProduct)

  return (
    <SiteShell>
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
        <Breadcrumbs items={[{ label: 'Home', onClick: () => shop.navigate('home') }, { label: 'Wishlist' }]} />
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-display text-4xl font-semibold sm:text-5xl">My Wishlist</h1>
          {items.length > 0 && <p className="text-plum-soft">{items.length} saved {items.length === 1 ? 'item' : 'items'}</p>}
        </div>

        {items.length === 0 ? (
          <div className="mt-10 rounded-[32px] bg-white px-6 py-16 text-center">
            <div className="relative mx-auto h-32 w-32">
              <div className="absolute inset-0 rounded-full bg-blush-soft" />
              <HeartGlyph className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 text-pink" />
              <Sparkle className="absolute right-1 top-2 h-6 w-6 text-purple" />
              <Sparkle className="absolute bottom-4 left-0 h-4 w-4 text-lavender" />
            </div>
            <h2 className="mt-6 font-display text-3xl font-semibold">Your wishlist is waiting for a little love ♡</h2>
            <p className="mx-auto mt-2 max-w-sm text-plum-soft">Tap the heart on anything you like and it’ll wait for you here.</p>
            <Button size="lg" className="mt-8" onClick={() => shop.navigate('shop')}>Explore Cute Finds</Button>
          </div>
        ) : (
          <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            <AnimatePresence initial={false}>
              {items.map((p) => {
                const soldOut = p.stock === 0
                return (
                  <motion.li key={p.id} layout exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }} className="flex flex-col">
                    <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-blush-soft">
                      <button onClick={() => shop.navigate('product', { id: p.id })} className="h-full w-full"><img src={p.image} alt={p.name} className={`h-full w-full object-cover ${soldOut ? 'opacity-60' : ''}`} /></button>
                      <button onClick={() => shop.toggleWishlist(p.id)} className="absolute right-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full bg-white/90 hover:text-danger" aria-label={`Remove ${p.name} from wishlist`}><X className="h-4 w-4" /></button>
                    </div>
                    <button onClick={() => shop.navigate('product', { id: p.id })} className="mt-3 text-left font-bold hover:text-pink">{p.name}</button>
                    <div className="mt-1 flex items-baseline gap-2"><span className="font-extrabold text-pink">{rs(p.price)}</span>{p.original && <span className="text-sm text-plum-soft line-through">{rs(p.original)}</span>}</div>
                    <p className={`mt-1 text-xs font-bold ${soldOut ? 'text-danger' : 'text-success'}`}>{soldOut ? 'Out of stock' : 'In stock'}</p>
                    <div className="mt-auto pt-3">
                      {soldOut ? (
                        <Button variant="outline" size="sm" className="w-full" onClick={() => shop.toast('We’ll let you know when it’s back ♡')}><Heart className="h-4 w-4" /> Notify Me</Button>
                      ) : (
                        <Button size="sm" className="w-full" onClick={() => shop.addToCart(p.id, p.colours?.[0])}><ShoppingBag className="h-4 w-4" /> Add to Cart</Button>
                      )}
                    </div>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </SiteShell>
  )
}

export const args = {
  state: 'default',
}

export const argTypes = {
  state: { control: 'radio', options: ['default', 'empty'] },
}
