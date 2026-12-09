import React from 'react'
import { SiteShell } from '../shared/components/SiteShell'
import { ProductBrowser } from '../shared/components/ProductBrowser'
import { ProductCard } from '../shared/components/ProductCard'
import { Breadcrumbs, HeartGlyph, SectionHeading, Sparkle } from '../shared/components/ui'
import { collections, CollectionId, findCollection, products } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function CollectionPage(props: Props) {
  const { collection } = { ...args, ...props }
  const shop = useShop()
  const c = findCollection(collection)
  if (!c) {
    return (
      <SiteShell>
        <div className="mx-auto max-w-lg px-4 py-24 text-center">
          <h1 className="font-display text-4xl font-semibold">We couldn’t find that collection</h1>
          <p className="mt-3 text-plum-soft">It may have been renamed. Have a look at everything instead.</p>
          <button onClick={() => shop.navigate('shop', { filter: 'all' })} className="mt-8 inline-flex h-12 items-center rounded-full bg-pink px-7 font-bold text-white hover:bg-pink-deep">Shop All</button>
        </div>
      </SiteShell>
    )
  }
  const navLabel = c.id === 'giftie-corner' ? 'Gift Sets' : c.name
  const related = products.filter((p) => p.collection !== c.id && (p.badge === 'Best Seller' || p.badge === 'Customer Favourite')).slice(0, 4)
  const others = collections.filter((x) => x.id !== c.id)

  return (
    <SiteShell active={navLabel}>
      <section className={c.tint}>
        <div className="mx-auto grid max-w-[1440px] items-center gap-8 px-4 py-8 sm:px-6 md:grid-cols-[1fr_1fr] md:py-12 lg:px-10">
          <div className="relative">
            <Breadcrumbs items={[{ label: 'Home', onClick: () => shop.navigate('home') }, { label: 'Collections', onClick: () => shop.navigate('shop') }, { label: c.name }]} />
            <h1 className="mt-5 font-display text-5xl font-semibold sm:text-7xl">{c.name}</h1>
            <p className="mt-3 font-display text-xl text-pink sm:text-2xl">{c.tagline}</p>
            <p className="mt-4 max-w-md text-plum-soft">{c.intro}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {c.types.map((t) => <span key={t} className="rounded-full bg-white/80 px-3 py-1.5 text-sm font-semibold">{t}</span>)}
            </div>
          </div>
          <div className="relative">
            <img src={c.image} alt={`${c.name} collection`} className="aspect-[4/3] w-full rounded-[32px] border-[6px] border-white object-cover shadow-soft" />
            <Sparkle className="absolute -left-3 -top-3 h-8 w-8 text-purple" />
            <HeartGlyph className="absolute -bottom-3 right-8 h-7 w-7 text-pink" />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
        <ProductBrowser key={c.id} lockCollection={c.id as CollectionId} />
      </div>

      <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
        <SectionHeading title="You might also love" sub="Favourites from our other collections." />
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
          {related.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
        <h3 className="mb-4 font-display text-xl font-semibold">More collections</h3>
        <div className="flex flex-wrap gap-2">
          {others.map((o) => (
            <button key={o.id} onClick={() => shop.navigate('collection', { id: o.id })} className={`flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-sm font-bold transition-[filter] duration-150 hover:brightness-95 ${o.tint}`}>
              <img src={o.image} alt="" className="h-8 w-8 rounded-full object-cover" /> {o.name}
            </button>
          ))}
        </div>
      </section>
    </SiteShell>
  )
}

export const args = {
  collection: 'hair-candy',
}

export const argTypes = {
  collection: { control: 'select', options: ['hair-candy', 'study-bunny', 'charm-world', 'pretty-things', 'daily-cutie', 'giftie-corner'] },
}
