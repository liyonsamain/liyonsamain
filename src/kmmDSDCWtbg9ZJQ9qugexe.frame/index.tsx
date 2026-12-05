import React, { useState } from 'react'
import { Facebook, Instagram, Mail, MessageCircle, Music2, Check } from 'lucide-react'
import { SiteShell } from '../shared/components/SiteShell'
import { Breadcrumbs, Button, Field } from '../shared/components/ui'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function Contact(props: Props) {
  const { state } = { ...args, ...props }
  const shop = useShop()
  const [sent, setSent] = useState(state === 'sent')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    const er: Record<string, string> = {}
    if (!String(d.get('name')).trim()) er.name = 'Please enter your name'
    if (!/^\S+@\S+\.\S+$/.test(String(d.get('email')))) er.email = 'Enter a valid email'
    if (String(d.get('message')).trim().length < 10) er.message = 'Tell us a little more (10+ characters)'
    setErrors(er)
    if (!Object.keys(er).length) setSent(true)
  }

  return (
    <SiteShell>
      <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-10">
        <Breadcrumbs items={[{ label: 'Home', onClick: () => shop.navigate('home') }, { label: 'Contact Us' }]} />
        <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <h1 className="font-display text-5xl font-semibold">Say hello ♡</h1>
            <p className="mt-4 max-w-md text-lg text-plum-soft">Questions about an order, a product or a gift idea? We’re happy to help — the quickest way to reach us is WhatsApp.</p>
            <ul className="mt-8 space-y-3">
              {CHANNELS.map(({ icon: Icon, label, value, tone }) => (
                <li key={label}>
                  <a href="#" onClick={(e) => e.preventDefault()} className="flex items-center gap-4 rounded-2xl bg-white p-4 transition-colors duration-150 hover:bg-blush-soft">
                    <span className={`grid h-11 w-11 place-items-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
                    <span><span className="block text-sm text-plum-soft">{label}</span><span className="font-bold">{value}</span></span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-plum-soft">Contact details are placeholders — set the real ones in admin Settings.</p>
          </div>

          <div className="rounded-[32px] bg-white p-6 sm:p-8">
            {sent ? (
              <div className="py-16 text-center">
                <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-mint"><Check className="h-8 w-8" /></div>
                <h2 className="mt-5 font-display text-3xl font-semibold">Message sent!</h2>
                <p className="mt-2 text-plum-soft">Thanks for reaching out. We’ll reply as soon as we can.</p>
                <Button variant="outline" className="mt-6" onClick={() => setSent(false)}>Send another</Button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
                <h2 className="font-display text-2xl font-semibold sm:col-span-2">Send us a message</h2>
                <Field label="Name" name="name" error={errors.name} />
                <Field label="Email" name="email" type="email" error={errors.email} />
                <Field label="Mobile number" name="phone" type="tel" optional />
                <label className="block">
                  <span className="mb-1.5 block text-sm font-bold">Subject</span>
                  <select name="subject" className="h-12 w-full rounded-2xl border-2 border-line bg-white px-4 outline-none focus:border-pink">
                    {['Order question', 'Product question', 'Returns', 'Wholesale / collab', 'Something else'].map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block text-sm font-bold">Message</span>
                  <textarea name="message" rows={5} className={`w-full rounded-2xl border-2 bg-white px-4 py-3 outline-none focus:border-pink ${errors.message ? 'border-danger' : 'border-line'}`} />
                  {errors.message && <span className="mt-1 block text-sm font-semibold text-danger">{errors.message}</span>}
                </label>
                <Button type="submit" size="lg" className="sm:col-span-2">Send Message</Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </SiteShell>
  )
}

export const args = {
  state: 'default',
}

export const argTypes = {
  state: { control: 'radio', options: ['default', 'sent'] },
}

const CHANNELS = [
  { icon: MessageCircle, label: 'WhatsApp', value: '+94 7X XXX XXXX', tone: 'bg-mint' },
  { icon: Mail, label: 'Email', value: 'hello@liyonsa.lk', tone: 'bg-blush' },
  { icon: Instagram, label: 'Instagram', value: '@liyonsa', tone: 'bg-lavender' },
  { icon: Music2, label: 'TikTok', value: '@liyonsa', tone: 'bg-butter' },
  { icon: Facebook, label: 'Facebook', value: 'LIYONSA', tone: 'bg-sky' },
]
