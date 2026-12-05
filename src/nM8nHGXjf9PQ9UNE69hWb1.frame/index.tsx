import React from 'react'
import { SiteShell } from '../shared/components/SiteShell'
import { Button, HeartGlyph, Sparkle } from '../shared/components/ui'
import { IMG } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function About(props: Props) {
  const { heading, story } = { ...args, ...props }
  const shop = useShop()
  return (
    <SiteShell>
      <section className="mx-auto grid max-w-[1440px] items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.1fr_1fr] md:py-20 lg:px-10">
        <div>
          <p className="font-display text-lg text-pink">About LIYONSA ♡</p>
          <h1 className="mt-3 font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">{heading}</h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-plum-soft">{story}</p>
          <Button size="lg" className="mt-8" onClick={() => shop.navigate('shop')}>Shop Now</Button>
        </div>
        <div className="relative">
          <div className="grid grid-cols-2 gap-3">
            <img src={IMG.hero} alt="" className="row-span-2 h-full w-full rounded-[32px] object-cover" />
            <img src={IMG.plush} alt="" className="aspect-square w-full rounded-[28px] object-cover" />
            <img src={IMG.bow} alt="" className="aspect-square w-full rounded-[28px] object-cover" />
          </div>
          <Sparkle className="absolute -left-3 -top-3 h-8 w-8 text-purple" />
          <HeartGlyph className="absolute -bottom-3 right-10 h-7 w-7 text-pink" />
        </div>
      </section>

      <section className="bg-blush-soft py-16">
        <div className="mx-auto max-w-[1100px] px-4 sm:px-6">
          <h2 className="text-center font-display text-4xl font-semibold">What we believe</h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {VALUES.map((v) => (
              <div key={v.title}>
                <div className={`h-2 w-12 rounded-full ${v.tone}`} />
                <h3 className="mt-4 font-display text-2xl font-semibold">{v.title}</h3>
                <p className="mt-2 leading-relaxed text-plum-soft">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1440px] items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 lg:px-10">
        <img src={IMG.packaging} alt="Opening a LIYONSA parcel" className="aspect-[4/3] w-full rounded-[32px] object-cover" />
        <div>
          <h2 className="font-display text-4xl font-semibold">Packed like a little present</h2>
          <p className="mt-4 max-w-md leading-relaxed text-plum-soft">Every order is wrapped by hand in tissue and ribbon, because opening a parcel should feel as lovely as what’s inside. We source from trusted local and international suppliers and check each piece before it reaches you.</p>
          <div className="mt-6 flex gap-2">
            {['bg-pink', 'bg-purple', 'bg-blush', 'bg-lavender', 'bg-butter', 'bg-mint', 'bg-sky'].map((c) => <span key={c} className={`h-8 w-8 rounded-full ${c}`} />)}
          </div>
        </div>
      </section>
    </SiteShell>
  )
}

export const args = {
  heading: 'A Little World Full of Lovely Things.',
  story: 'LIYONSA was created for those who find happiness in the little things. From cute everyday accessories to thoughtful gifts, we bring together lovely finds that make your everyday moments a little more special.',
}

export const argTypes = {
  heading: { control: 'text' },
  story: { control: 'text' },
}

const VALUES = [
  { title: 'Chosen with care', text: 'We pick every product ourselves, looking for quality, comfort and that little spark of joy.', tone: 'bg-pink' },
  { title: 'Kind prices', text: 'Cute shouldn’t cost a fortune. We keep our little finds affordable for everyday treats.', tone: 'bg-purple' },
  { title: 'Friendly always', text: 'Real people answer your messages — on WhatsApp, Instagram or email.', tone: 'bg-butter' },
]
