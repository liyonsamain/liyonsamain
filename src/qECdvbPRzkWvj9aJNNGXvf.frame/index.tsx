import React from 'react'
import { SiteShell } from '../shared/components/SiteShell'
import { ProductBrowser } from '../shared/components/ProductBrowser'
import { Breadcrumbs, Sparkle } from '../shared/components/ui'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function ShopAll(props: Props) {
  const { filter, state } = { ...args, ...props }
  const shop = useShop()
  const copy = COPY[filter] ?? COPY.all
  return (
    <SiteShell active={filter === 'new' ? 'New Arrivals' : 'Shop All'}>
      <section className="border-b border-line bg-blush-soft">
        <div className="relative mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
          <Breadcrumbs items={[{ label: 'Home', onClick: () => shop.navigate('home') }, { label: copy.title }]} />
          <h1 className="mt-4 font-display text-4xl font-semibold sm:text-6xl">{copy.title}</h1>
          <p className="mt-3 max-w-lg text-lg text-plum-soft">{copy.text}</p>
          <Sparkle className="absolute right-10 top-10 hidden h-10 w-10 text-purple sm:block" />
          <Sparkle className="absolute right-24 top-24 hidden h-5 w-5 text-pink sm:block" />
        </div>
      </section>
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
        <ProductBrowser key={filter} initialFlags={filter === 'all' ? [] : [filter]} loading={state === 'loading'} />
      </div>
    </SiteShell>
  )
}

export const args = {
  filter: 'all',
  state: 'default',
}

export const argTypes = {
  filter: { control: 'select', options: ['all', 'new', 'best', 'sale'] },
  state: { control: 'radio', options: ['default', 'loading'] },
}

const COPY: Record<string, { title: string; text: string }> = {
  all: { title: 'Shop All', text: 'Find something lovely for every little moment.' },
  new: { title: 'New Arrivals', text: 'Freshly landed little things — the newest additions to our little world.' },
  best: { title: 'Best Sellers', text: 'The cute finds everyone keeps adding to their bag.' },
  sale: { title: 'On Sale', text: 'Lovely things at even lovelier prices, while stocks last.' },
}
