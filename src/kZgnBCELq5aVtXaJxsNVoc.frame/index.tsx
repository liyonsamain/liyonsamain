import React from 'react'
import { MessageCircle } from 'lucide-react'
import { SiteShell } from '../shared/components/SiteShell'
import { Accordion, Breadcrumbs, Button, PlaceholderNote } from '../shared/components/ui'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function FAQ(props: Props) {
  const { showPlaceholderNote } = { ...args, ...props }
  const shop = useShop()
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Breadcrumbs items={[{ label: 'Home', onClick: () => shop.navigate('home') }, { label: 'FAQs' }]} />
        <h1 className="mt-6 font-display text-5xl font-semibold">Frequently asked questions</h1>
        <p className="mt-3 text-lg text-plum-soft">Everything you might want to know about ordering from LIYONSA.</p>
        {showPlaceholderNote && <div className="mt-6"><PlaceholderNote>Answers marked as policy-dependent should be finalised before launch.</PlaceholderNote></div>}
        <div className="mt-8">
          <Accordion items={QA.map(([q, a]) => ({ q, a }))} />
        </div>
        <div className="mt-12 flex flex-col items-center gap-4 rounded-[28px] bg-blush-soft p-8 text-center">
          <h2 className="font-display text-2xl font-semibold">Still have a question?</h2>
          <p className="text-plum-soft">We’re happy to help — message us anytime.</p>
          <Button onClick={() => shop.navigate('contact')}><MessageCircle className="h-4 w-4" /> Contact Us</Button>
        </div>
      </div>
    </SiteShell>
  )
}

export const args = {
  showPlaceholderNote: true,
}

export const argTypes = {
  showPlaceholderNote: { control: 'boolean' },
}

const QA: [string, string][] = [
  ['How do I place an order?', 'Add the items you love to your bag, tap Proceed to Checkout, fill in your delivery details and choose a payment method. No account is needed.'],
  ['Do you offer Cash on Delivery?', 'Yes — Cash on Delivery is available. You pay the courier when your parcel arrives.'],
  ['How much is delivery?', '[Placeholder] Standard delivery is currently shown as Rs. 400, free for orders over Rs. 5,000. Final charges will be confirmed in store settings.'],
  ['How long does delivery take?', '[Placeholder] Delivery times depend on your location and courier. Estimated timelines will be added once confirmed.'],
  ['Can I change my order?', '[Placeholder] Contact us as soon as possible on WhatsApp with your order number. We’ll do our best to help before your order is packed.'],
  ['Can I return a product?', '[Placeholder] Return eligibility and timelines will be described on the Returns and Refunds page once finalised.'],
  ['How can I track my order?', 'Go to My Account → Order Tracking, or use the link in your confirmation message. Tracking details appear once your order is dispatched.'],
  ['How do I contact customer support?', 'Message us on WhatsApp, Instagram or via the Contact Us page. We reply as soon as we can.'],
  ['Are products available in different colours?', 'Many are! Available colours are shown on each product page. If a colour is sold out, tap Notify Me on your wishlist.'],
  ['What happens if a product is damaged?', '[Placeholder] Please send us a photo within the time stated in our Returns policy and we’ll work out the best solution with you.'],
]
