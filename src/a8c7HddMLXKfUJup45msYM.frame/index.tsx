import React, { useEffect, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { SiteShell } from '../shared/components/SiteShell'
import { Button, Field, HeartGlyph, Sparkle } from '../shared/components/ui'
import { IMG } from '../shared/data/catalog'
import { api, ApiError } from '../shared/api'
import { useShop } from '../shared/store'

type Props = Partial<typeof args>

export default function SignIn(props: Props & { resetToken?: string; next?: string }) {
  const { mode: initialMode } = { ...args, ...props }
  const { resetToken, next } = props
  const shop = useShop()
  const [mode, setMode] = useState(initialMode)
  const [show, setShow] = useState(false)
  const [v, setV] = useState({ name: '', phone: '', email: '', id: '', password: '', confirm: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  useEffect(() => { setMode(initialMode); setErrors({}) }, [initialMode])

  const bind = (k: keyof typeof v) => ({ value: v[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => { setV({ ...v, [k]: e.target.value }); setErrors({ ...errors, [k]: '' }) }, error: errors[k] })

  const [sent, setSent] = useState<{ message: string; devResetUrl?: string } | null>(null)
  const switchMode = (m: string) => { setMode(m); setErrors({}); setSent(null) }
  const strong = (pw: string) => pw.length >= 8 && /[A-Za-z]/.test(pw) && /\d/.test(pw)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    const er: Record<string, string> = {}
    if (mode === 'login') {
      if (!v.id.trim()) er.id = 'Enter your mobile number or email'
      if (!v.password) er.password = 'Enter your password'
    } else if (mode === 'register') {
      if (v.name.trim().length < 2) er.name = 'Please enter your full name'
      if (!/^(\+?94|0)?7\d[\s-]?\d{3}[\s-]?\d{4}$/.test(v.phone.trim())) er.phone = 'Enter a valid mobile number, e.g. 077 123 4567'
      if (v.email && !/^\S+@\S+\.\S+$/.test(v.email)) er.email = 'That email doesn’t look right'
      if (!strong(v.password)) er.password = 'Use at least 8 characters, with letters and numbers'
      if (v.confirm !== v.password) er.confirm = 'Passwords don’t match'
    } else if (mode === 'reset') {
      if (!strong(v.password)) er.password = 'Use at least 8 characters, with letters and numbers'
      if (v.confirm !== v.password) er.confirm = 'Passwords don’t match'
    } else if (!v.id.trim()) er.id = 'Enter your mobile number or email'
    setErrors(er)
    if (Object.keys(er).length) return

    // Magic Patterns canvas: no server, keep the original simulated flow.
    if (!shop.remote) {
      setBusy(true)
      setTimeout(() => {
        setBusy(false)
        if (mode === 'forgot') { shop.toast('Reset link sent ♡'); setMode('login') }
        else { shop.toast(mode === 'login' ? 'Welcome back! ♡' : 'Account created — welcome to LIYONSA ♡'); shop.navigate('account') }
      }, 600)
      return
    }

    setBusy(true)
    try {
      if (mode === 'forgot') {
        setSent(await api<{ message: string; devResetUrl?: string }>('POST', '/auth/forgot-password', { identifier: v.id.trim() }))
      } else {
        const user = mode === 'login'
          ? await shop.signIn('/auth/login', { identifier: v.id.trim(), password: v.password })
          : mode === 'register'
            ? await shop.signIn('/auth/register', { name: v.name.trim(), phone: v.phone.trim(), email: v.email.trim() || undefined, password: v.password })
            : await shop.signIn('/auth/reset-password', { token: resetToken ?? '', password: v.password })
        shop.toast(mode === 'login' ? `Welcome back, ${user.name.split(' ')[0]}! ♡` : mode === 'register' ? 'Account created — welcome to LIYONSA ♡' : 'Password changed. You’re signed in ♡')
        shop.navigate(next ?? 'account')
      }
    } catch (err) {
      if (err instanceof ApiError) {
        const map: Record<string, string> = { identifier: 'id', token: 'password' }
        const fields = err.fields ? Object.fromEntries(Object.entries(err.fields).map(([k, msg]) => [map[k] ?? k, msg])) : {}
        setErrors(Object.keys(fields).length ? fields : { [mode === 'register' ? 'phone' : mode === 'reset' ? 'password' : 'id']: err.message })
      } else setErrors({ id: 'Something went wrong. Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'login' ? 'Welcome back ♡' : mode === 'register' ? 'Create your account' : mode === 'reset' ? 'Choose a new password' : 'Reset your password'
  const sub = mode === 'login' ? 'Sign in to track orders and see your wishlist.' : mode === 'register' ? 'Save addresses, track orders and checkout faster.' : mode === 'reset' ? 'Use at least 8 characters, with letters and numbers.' : 'We’ll send a reset link to your mobile or email.'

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

          {sent ? (
            <div className="mt-8 rounded-[24px] bg-white p-6" role="status">
              <p className="font-bold">Check your messages ♡</p>
              <p className="mt-1 text-sm text-plum-soft">{sent.message} The link works for 30 minutes.</p>
              {sent.devResetUrl && (
                <p className="mt-4 rounded-xl bg-butter/40 p-3 text-xs text-plum">
                  <b>Development only:</b> no email or SMS service is connected yet, so here is the link. <a href={sent.devResetUrl} className="break-all font-bold text-purple underline">Open reset link</a>
                </p>
              )}
              <Button variant="outline" className="mt-5 w-full" onClick={() => switchMode('login')}>Back to login</Button>
            </div>
          ) : mode === 'reset' && !resetToken ? (
            <div className="mt-8 rounded-[24px] bg-white p-6" role="alert">
              <p className="font-bold">This reset link is incomplete</p>
              <p className="mt-1 text-sm text-plum-soft">Please open the full link from your message, or request a new one.</p>
              <Button variant="outline" className="mt-5 w-full" onClick={() => switchMode('forgot')}>Request a new link</Button>
            </div>
          ) : (
          <form onSubmit={submit} noValidate className="mt-8 space-y-4">
            {mode === 'register' && (
              <>
                <Field label="Full name" autoComplete="name" {...bind('name')} />
                <Field label="Mobile number" type="tel" placeholder="077 123 4567" {...bind('phone')} />
                <Field label="Email" optional type="email" {...bind('email')} />
              </>
            )}
            {(mode === 'login' || mode === 'forgot') && <Field label="Mobile number or email" placeholder="077 123 4567 or you@example.com" autoComplete="username" {...bind('id')} />}
            {mode !== 'forgot' && (
              <div className="relative">
                <Field label={mode === 'reset' ? 'New password' : 'Password'} type={show ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} {...bind('password')} />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-[34px] grid h-9 w-9 place-items-center rounded-full text-plum-soft hover:text-pink" aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
              </div>
            )}
            {(mode === 'register' || mode === 'reset') && <Field label="Confirm password" type="password" autoComplete="new-password" {...bind('confirm')} />}
            {mode === 'login' && (
              <div className="flex justify-end"><button type="button" onClick={() => switchMode('forgot')} className="text-sm font-bold text-purple hover:underline">Forgot password?</button></div>
            )}
            <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? 'Just a moment…' : mode === 'login' ? 'Login' : mode === 'register' ? 'Create Account' : mode === 'reset' ? 'Save New Password' : 'Send Reset Link'}</Button>
          </form>
          )}

          <p className="mt-6 text-center text-sm text-plum-soft">
            {mode === 'login' ? <>New to LIYONSA? <button onClick={() => switchMode('register')} className="font-bold text-pink hover:underline">Create an account</button></> : <>Already have an account? <button onClick={() => switchMode('login')} className="font-bold text-pink hover:underline">Login</button></>}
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
  mode: { control: 'radio', options: ['login', 'register', 'forgot', 'reset'] },
}
