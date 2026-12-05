import React from 'react'
import { ArrowRight, Gift, HeartHandshake, Sparkles, Wallet, Instagram, Quote } from 'lucide-react'
import { SiteShell } from '../shared/components/SiteShell'
import { ProductCard } from '../shared/components/ProductCard'
import { Button, HeartGlyph, SectionHeading, Sparkle, Stars } from '../shared/components/ui'
import { bundles, collections, findProduct, IMG, products, rs, sampleReviews } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function Home(props: Props) {
  const { heroHeadline, heroText, promoHeadline, showReviews } = { ...args, ...props }
  const shop = useShop()
  const newArrivals = products.filter((p) => p.isNew).slice(0, 8)
  const bestSellers = products.filter((p) => p.badge === 'Best Seller' || p.badge === 'Trending' || p.badge === 'Customer Favourite').slice(0, 8)

  return (
    <SiteShell active="Home">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-4 pb-14 pt-8 sm:px-6 md:grid-cols-[1.05fr_1fr] md:pb-20 md:pt-14 lg:gap-16 lg:px-10">
          <div className="relative z-10 order-2 md:order-1">
            <h1 className="font-display text-[44px] font-semibold leading-[1.02] text-plum sm:text-6xl lg:text-7xl">
              {heroHeadline.split('. ').map((line, i, arr) => (
                <span key={i} className={i === 1 ? 'block text-pink' : 'block'}>{line}{i < arr.length - 1 ? '.' : ''}</span>
              ))}
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-plum-soft">{heroText}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => shop.navigate('shop', { filter: 'new' })}>Shop New Arrivals <ArrowRight className="h-4 w-4" /></Button>
              <Button size="lg" variant="outline" onClick={() => document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth' })}>Explore Collections</Button>
            </div>
            <div className="mt-10 flex items-center gap-4">
              <div className="flex -space-x-3">
                {[IMG.clawClip, IMG.plush, IMG.bow].map((src) => (
                  <img key={src} src={src} alt="" className="h-11 w-11 rounded-full border-2 border-cream object-cover" />
                ))}
              </div>
              <p className="text-sm text-plum-soft"><b className="text-plum">30+ little finds</b> across six collections,<br className="hidden sm:block" /> packed with care in Sri Lanka.</p>
            </div>
          </div>
          <div className="relative order-1 mx-auto w-full max-w-[520px] md:order-2">
            <div className="absolute -right-6 top-10 h-[85%] w-[85%] rounded-[48%_52%_44%_56%/55%_45%_55%_45%] bg-blush" aria-hidden />
            <div className="relative overflow-hidden rounded-t-[999px] rounded-b-[40px] border-[6px] border-white shadow-soft">
              <img src={IMG.hero} alt="Pastel claw clips, scrunchies, a ribbon bow, phone charm and bunny keychain" className="aspect-[4/5] w-full object-cover" />
            </div>
            <Sparkle className="absolute -left-2 top-8 h-8 w-8 text-purple" />
            <Sparkle className="absolute left-8 top-0 h-4 w-4 text-lavender" />
            <HeartGlyph className="absolute -right-1 bottom-24 h-7 w-7 text-pink" />
            <div className="absolute -left-3 bottom-8 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-soft sm:-left-8">
              <img src={IMG.scrunchie} alt="" className="h-11 w-11 rounded-xl object-cover" />
              <div>
                <p className="text-xs font-semibold text-plum-soft">This week’s favourite</p>
                <p className="text-sm font-bold text-plum">Satin Scrunchie Trio · <span className="text-pink">{rs(390)}</span></p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Collections */}
      <section id="collections" className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10">
        <SectionHeading title="Shop by Collection" sub="Six little worlds, each with its own kind of cute." />
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {collections.map((c) => (
            <button key={c.id} onClick={() => shop.navigate('collection', { id: c.id })} className={`group flex flex-col overflow-hidden rounded-[28px] text-left ${c.tint}`}>
              <div className="aspect-[4/3] overflow-hidden">
                <img src={c.image} alt="" className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]" />
              </div>
              <div className="flex flex-1 flex-col p-4 sm:p-6">
                <h3 className="font-display text-xl font-semibold text-plum sm:text-2xl">{c.name}</h3>
                <p className="mt-1 hidden text-[15px] text-plum-soft sm:block">{c.tagline}</p>
                <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-bold text-pink">Shop Now <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-1" /></span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* New arrivals */}
      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10">
        <SectionHeading
          title="New Arrivals"
          sub="Freshly landed little things — get them before they’re gone."
          action={<Button variant="outline" size="sm" onClick={() => shop.navigate('shop', { filter: 'new' })} className="hidden sm:inline-flex">View All New Arrivals</Button>}
        />
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
          {newArrivals.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
        <div className="mt-8 flex justify-center sm:hidden">
          <Button variant="outline" onClick={() => shop.navigate('shop', { filter: 'new' })}>View All New Arrivals</Button>
        </div>
      </section>

      {/* Promo banner */}
      <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="relative grid overflow-hidden rounded-[36px] bg-pink md:grid-cols-[1.2fr_1fr]">
          <div className="relative z-10 p-8 sm:p-12 lg:p-16">
            <h2 className="font-display text-4xl font-semibold leading-tight text-white sm:text-5xl">{promoHeadline}</h2>
            <p className="mt-4 max-w-md text-lg text-white/90">Find little things that make ordinary days feel special.</p>
            <button onClick={() => shop.navigate('shop')} className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-cream px-7 font-bold text-pink transition-[background-color,transform] duration-150 hover:bg-white active:scale-[0.97]">
              Explore the Collection <ArrowRight className="h-4 w-4" />
            </button>
            <Sparkle className="absolute right-8 top-8 h-6 w-6 text-butter md:right-4" />
          </div>
          <div className="relative min-h-[240px] bg-lavender">
            <img src={IMG.packaging} alt="Unboxing a LIYONSA parcel tied with pink ribbon" className="absolute inset-0 h-full w-full object-cover" />
          </div>
        </div>
      </section>

      {/* Best sellers carousel */}
      <section className="py-12">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <SectionHeading title="Best Sellers" sub="The little things everyone keeps coming back for." action={<Button variant="ghost" size="sm" onClick={() => shop.navigate('shop', { filter: 'best' })}>See all <ArrowRight className="h-4 w-4" /></Button>} />
        </div>
        <div className="mx-auto max-w-[1440px] overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:px-6 lg:px-10">
          <div className="flex snap-x gap-4 sm:gap-5">
            {bestSellers.map((p) => (
              <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[30%] lg:w-[calc(25%-15px)]">
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bundles */}
      <section className="bg-blush-soft py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <SectionHeading title="Bundles & Gift Sets" sub="Hand-picked sets that cost less together — and make the cutest gifts." />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {bundles.map((b) => (
              <article key={b.id} className="flex flex-col overflow-hidden rounded-[28px] bg-white">
                <img src={b.image} alt="" className="aspect-[5/4] w-full object-cover" />
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-xl font-semibold">{b.name}</h3>
                  <div className="mt-3 flex items-center gap-1.5">
                    {b.includes.map((id) => (
                      <img key={id} src={findProduct(id).image} title={findProduct(id).name} alt={findProduct(id).name} className="h-10 w-10 rounded-xl border border-line object-cover" />
                    ))}
                    <span className="ml-1 text-xs font-semibold text-plum-soft">{b.includes.length} items</span>
                  </div>
                  <div className="mt-auto flex items-end justify-between gap-2 pt-5">
                    <div>
                      <p className="text-xs text-plum-soft line-through">Worth {rs(b.worth)}</p>
                      <p className="text-lg font-extrabold text-pink">{rs(b.price)}</p>
                    </div>
                    <Button size="sm" onClick={() => b.includes.forEach((id, i) => i === 0 && shop.addToCart(id))}>Add Set</Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Why LIYONSA */}
      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-10">
        <h2 className="text-center font-display text-3xl font-semibold sm:text-4xl">Why Shop at LIYONSA?</h2>
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
          {WHY.map(({ icon: Icon, title, text, tone }) => (
            <div key={title} className="text-center">
              <div className={`mx-auto grid h-16 w-16 place-items-center rounded-[22px] ${tone}`}><Icon className="h-7 w-7 text-plum" /></div>
              <h3 className="mt-4 font-display text-lg font-semibold leading-tight">{title}</h3>
              <p className="mx-auto mt-1.5 max-w-[240px] text-sm text-plum-soft">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Instagram */}
      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold sm:text-4xl">Follow Our Little World ♡</h2>
            <p className="mt-2 text-plum-soft">New drops, packing days and happy parcels — on Instagram first.</p>
          </div>
          <Button variant="secondary"><Instagram className="h-4 w-4" /> Follow @liyonsa</Button>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-6">
          {[IMG.hero, IMG.packaging, IMG.charmWorld, IMG.giftie, IMG.studyBunny, IMG.prettyThings].map((src) => (
            <a key={src} href="#" onClick={(e) => e.preventDefault()} className="group relative aspect-square overflow-hidden rounded-2xl">
              <img src={src} alt="" className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105" />
              <span className="absolute inset-0 grid place-items-center bg-plum/0 text-white opacity-0 transition-[opacity,background-color] duration-200 group-hover:bg-plum/30 group-hover:opacity-100"><Instagram className="h-6 w-6" /></span>
            </a>
          ))}
        </div>
      </section>

      {/* Reviews */}
      {showReviews && (
        <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10">
          <SectionHeading title="Little Notes of Love" sub="Sample customer reviews — placeholder content until real reviews are collected." />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {sampleReviews.map((r) => (
              <figure key={r.name} className="flex flex-col rounded-[24px] bg-white p-6">
                <Quote className="h-6 w-6 text-lavender" />
                <blockquote className="mt-3 flex-1 text-[15px] leading-relaxed text-plum">{r.text}</blockquote>
                <figcaption className="mt-5 border-t border-line pt-4">
                  <Stars value={r.rating} />
                  <p className="mt-1.5 text-sm font-bold">{r.name}</p>
                  <p className="text-xs text-plum-soft">on {r.product}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Newsletter */}
      <section className="mx-auto max-w-[1440px] px-4 pt-10 sm:px-6 lg:px-10">
        <div className="relative overflow-hidden rounded-[36px] bg-lavender/60 px-6 py-12 text-center sm:px-12 sm:py-16">
          <Sparkle className="absolute left-10 top-10 h-6 w-6 text-purple" />
          <HeartGlyph className="absolute bottom-10 right-12 h-6 w-6 text-pink" />
          <h2 className="font-display text-3xl font-semibold sm:text-5xl">Stay in the Cute Loop!</h2>
          <p className="mx-auto mt-3 max-w-md text-plum-soft">Get updates about new arrivals, special offers and lovely little surprises.</p>
          <form onSubmit={(e) => { e.preventDefault(); shop.toast('You’re subscribed! ♡') }} className="mx-auto mt-8 flex max-w-md flex-col gap-2 sm:flex-row sm:rounded-full sm:bg-white sm:p-1.5">
            <input type="email" required placeholder="you@example.com" className="h-12 min-w-0 flex-1 rounded-full bg-white px-5 text-plum outline-none placeholder:text-plum/40 sm:h-11" />
            <Button type="submit" className="sm:h-11">Subscribe</Button>
          </form>
        </div>
      </section>
    </SiteShell>
  )
}

export const args = {
  heroHeadline: 'Little Things. Lovely Feelings.',
  heroText: 'Discover your next favourite little thing. From cute accessories to everyday essentials, find something lovely at LIYONSA.',
  promoHeadline: 'Your Daily Dose of Cute ♡',
  showReviews: true,
}

export const argTypes = {
  heroHeadline: { control: 'text' },
  heroText: { control: 'text' },
  promoHeadline: { control: 'text' },
  showReviews: { control: 'boolean' },
}

const WHY = [
  { icon: Sparkles, title: 'Carefully Selected Products', text: 'Every piece is picked by hand for quality and cuteness.', tone: 'bg-blush' },
  { icon: Wallet, title: 'Affordable Little Finds', text: 'Lovely things at prices that feel kind to your wallet.', tone: 'bg-butter' },
  { icon: Gift, title: 'Cute Gift-Worthy Packaging', text: 'Wrapped in tissue and ribbon, ready to give or keep.', tone: 'bg-lavender' },
  { icon: HeartHandshake, title: 'Friendly Customer Support', text: 'Questions? Message us on WhatsApp or Instagram.', tone: 'bg-mint' },
]
