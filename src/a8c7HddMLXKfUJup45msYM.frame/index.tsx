import React, { useEffect, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { SiteShell } from '../shared/components/SiteShell'
import { Button, Field, HeartGlyph, Sparkle } from '../shared/components/ui'
import { IMG } from '../shared/data/catalog'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function SignIn(props: Props) {
  const { mode: initialMode } = { ...args, ...props }
  const shop = useShop()
  const [mode, setMode] = useState(initialMode)
  const [show, setShow] = useState(false)
  const [v, setV] = useState({ name: '', phone: '', email: '', id: '', password: '', confirm: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  useEffect(() => { setMode(initialMode); setErrors({}) }, [initialMode])

  const bind = (k: keyof typeof v) => ({ value: v[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => { setV({ ...v, [k]: e.target.value }); setErrors({ ...errors, [k]: '' }) }, error: errors[k] })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (mode === 'login') {
      if (!v.id.trim()) er.id = 'Enter your mobile number or email'
      if (v.password.length < 6) er.password = 'Password must be at least 6 characters'
    } else if (mode === 'register') {
      if (v.name.trim().length < 3) er.name = 'Please enter your full name'
      if (!/^0?7\d\s?\d{3}\s?\d{4}$/.test(v.phone.trim())) er.phone = 'Enter a valid mobile number, e.g. 077 123 4567'
      if (v.email && !/^\S+@\S+\.\S+$/.test(v.email)) er.email = 'That email doesn’t look right'
      if (v.password.length < 8) er.password = 'Use at least 8 characters'
      if (v.confirm !== v.password) er.confirm = 'Passwords don’t match'
    } else if (!v.id.trim()) er.id = 'Enter your mobile number or email'
    setErrors(er)
    if (Object.keys(er).length) return
    setBusy(true)
    setTimeout(() => {
      setBusy(false)
      if (mode === 'forgot') { shop.toast('Reset link sent ♡'); setMode('login') }
      else { shop.toast(mode === 'login' ? 'Welcome back! ♡' : 'Account created — welcome to LIYONSA ♡'); shop.navigate('account') }
    }, 600)
  }

  const title = mode === 'login' ? 'Welcome back ♡' : mode === 'register' ? 'Create your account' : 'Reset your password'
  const sub = mode === 'login' ? 'Sign in to track orders and see your wishlist.' : mode === 'register' ? 'Save addresses, track orders and checkout faster.' : 'We’ll send a reset link to your mobile or email.'

  return (
    <SiteShell>
      <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 py-10 sm:px-6 md:grid-cols-2 md:py-16 lg:gap-16">
        <div className="relative hidden md:block">
          <img src={IMG.packaging} alt="" className="aspect-[4/5] w-full rounded-[40px] object-cover" />
          <div className="absolute bottom-6 left-6 right-6 rounded-[24px] bg-cream/95 p-5">
            <p className="font-display text-2xl font-semibold">Little things. Lovely feelings.</p>
            <p className="mt-1 text-sm text-plum-soft">Members get early access to new drops and launch offers.</p>
          </div>
          <Sparkle className="absolute -right-3 top-10 h-8 w-8 text-purple" />
          <HeartGlyph className="absolute -left-3 top-1/3 h-7 w-7 text-pink" />
        </div>

        <div className="mx-auto w-full max-w-md">
          <h1 className="font-display text-4xl font-semibold">{title}</h1>
          <p className="mt-2 text-plum-soft">{sub}</p>

          <form onSubmit={submit} noValidate className="mt-8 space-y-4">
            {mode === 'register' && (
              <>
                <Field label="Full name" autoComplete="name" {...bind('name')} />
                <Field label="Mobile number" type="tel" placeholder="077 123 4567" {...bind('phone')} />
                <Field label="Email" optional type="email" {...bind('email')} />
              </>
            )}
            {mode !== 'register' && <Field label="Mobile number or email" placeholder="077 123 4567 or you@example.com" {...bind('id')} />}
            {mode !== 'forgot' && (
              <div className="relative">
                <Field label="Password" type={show ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} {...bind('password')} />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-[34px] grid h-9 w-9 place-items-center rounded-full text-plum-soft hover:text-pink" aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
              </div>
            )}
            {mode === 'register' && <Field label="Confirm password" type="password" autoComplete="new-password" {...bind('confirm')} />}
            {mode === 'login' && (
              <div className="flex justify-end"><button type="button" onClick={() => setMode('forgot')} className="text-sm font-bold text-purple hover:underline">Forgot password?</button></div>
            )}
            <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? 'Just a moment…' : mode === 'login' ? 'Login' : mode === 'register' ? 'Create Account' : 'Send Reset Link'}</Button>
          </form>

          <p className="mt-6 text-center text-sm text-plum-soft">
            {mode === 'login' ? <>New to LIYONSA? <button onClick={() => setMode('register')} className="font-bold text-pink hover:underline">Create an account</button></> : <>Already have an account? <button onClick={() => setMode('login')} className="font-bold text-pink hover:underline">Login</button></>}
          </p>
          <p className="mt-3 text-center text-xs text-plum-soft">You can always check out as a guest — no account needed.</p>
        </div>
      </div>
    </SiteShell>
  )
}

export const args = {
  mode: 'login',
}

export const argTypes = {
  mode: { control: 'radio', options: ['login', 'register', 'forgot'] },
}
