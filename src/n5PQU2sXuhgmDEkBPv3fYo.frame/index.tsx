import React from 'react'
import { SiteShell } from '../shared/components/SiteShell'
import { Breadcrumbs, PlaceholderNote } from '../shared/components/ui'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function PolicyPage(props: Props) {
  const { doc } = { ...args, ...props }
  const shop = useShop()
  const d = DOCS[doc] ?? DOCS.delivery
  return (
    <SiteShell>
      <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
        <Breadcrumbs items={[{ label: 'Home', onClick: () => shop.navigate('home') }, { label: d.title }]} />
        <div className="mt-6 grid gap-10 md:grid-cols-[220px_1fr]">
          <nav className="flex gap-2 overflow-x-auto [scrollbar-width:none] md:sticky md:top-24 md:flex-col md:self-start">
            {Object.entries(DOCS).map(([id, x]) => (
              <button key={id} onClick={() => shop.navigate('policy', { doc: id })} className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-left text-sm font-bold md:rounded-xl ${id === doc ? 'bg-blush-soft text-pink' : 'text-plum hover:bg-white'}`}>{x.title}</button>
            ))}
          </nav>
          <article className="min-w-0">
            <h1 className="font-display text-4xl font-semibold sm:text-5xl">{d.title}</h1>
            <p className="mt-2 text-sm text-plum-soft">Last updated: [date to be added]</p>
            <div className="mt-6"><PlaceholderNote>This page contains draft placeholder content. Final terms must be reviewed and confirmed before the store goes live.</PlaceholderNote></div>
            <div className="mt-8 space-y-8">
              {d.sections.map(([h, body]) => (
                <section key={h}>
                  <h2 className="font-display text-2xl font-semibold">{h}</h2>
                  <p className="mt-2 max-w-[65ch] leading-relaxed text-plum-soft">{body}</p>
                </section>
              ))}
            </div>
          </article>
        </div>
      </div>
    </SiteShell>
  )
}

export const args = {
  doc: 'delivery',
}

export const argTypes = {
  doc: { control: 'select', options: ['delivery', 'returns', 'privacy', 'terms'] },
}

const DOCS: Record<string, { title: string; sections: [string, string][] }> = {
  delivery: { title: 'Delivery Information', sections: [
    ['Where we deliver', 'We deliver island-wide across Sri Lanka through our courier partner. [Confirm courier and coverage.]'],
    ['Delivery charges', 'Standard delivery: Rs. [amount]. Free delivery on orders over Rs. [amount]. Charges are shown at checkout before you place your order.'],
    ['Estimated delivery time', '[Add estimated timelines by area once confirmed with the courier.] Delivery times are estimates and may vary during holidays or sale periods.'],
    ['Cash on Delivery', 'Please keep the exact amount ready if possible. The courier may contact you by phone before delivery.'],
  ] },
  returns: { title: 'Returns and Refunds', sections: [
    ['Eligibility', '[Describe which items can be returned and within how many days of delivery.]'],
    ['Damaged or incorrect items', '[Describe how customers should report damaged or incorrect items, including photos and the reporting window.]'],
    ['How to request a return', 'Contact us on WhatsApp or via the Contact Us page with your order number and the item you’d like to return.'],
    ['Refunds', '[Describe refund method and timeline for COD and online payments.]'],
  ] },
  privacy: { title: 'Privacy Policy', sections: [
    ['Information we collect', 'Name, mobile number, delivery address and optional email, used to process and deliver your orders.'],
    ['How we use it', 'To fulfil orders, contact you about deliveries and, if you subscribe, send occasional updates. [Confirm any additional uses.]'],
    ['Sharing', 'We share delivery details with our courier partner only as needed to deliver your order. [List any other processors.]'],
    ['Your choices', 'You can unsubscribe from emails at any time and contact us to update or delete your information.'],
  ] },
  terms: { title: 'Terms and Conditions', sections: [
    ['About these terms', '[Add the legal business name and registration details.] By placing an order you agree to these terms.'],
    ['Products and pricing', 'Prices are shown in Sri Lankan Rupees (LKR). Product colours may vary slightly from photos.'],
    ['Orders', '[Describe order acceptance, cancellations and stock availability.]'],
    ['Contact', 'For questions about these terms, contact us via the Contact Us page.'],
  ] },
}
