import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { ApiError } from '../../api/client'
import { useAuth } from '../auth'
import { Button, inputCls, labelCls } from '../ui'

export default function Login() {
  const { status, login } = useAuth()
  const nav = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/admin/dashboard'
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [fieldErr, setFieldErr] = useState<{ email?: string; password?: string }>({})
  if (status === 'authed') return <Navigate to="/admin/dashboard" replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const fe: typeof fieldErr = {}
    if (!email.trim()) fe.email = 'Please enter your email.'; else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) fe.email = 'Please enter a valid email address.'
    if (!password) fe.password = 'Please enter your password.'
    setFieldErr(fe); setError('')
    if (fe.email || fe.password) return
    setBusy(true)
    try { await login(email.trim(), password); nav(from, { replace: true }) }
    catch (err) { setError(err instanceof ApiError ? err.message : 'Sign-in failed. Please try again.') }
    finally { setBusy(false) }
  }

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-charcoal px-5 py-10">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -left-40 top-1/4 h-[30rem] w-[30rem] rounded-full bg-forest blur-[120px]" /><div className="absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-crimson/15 blur-[130px]" />
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '64px 64px' }} />
      </div>
      <form onSubmit={submit} noValidate aria-label="Admin sign in" className="relative z-10 w-full max-w-md border border-white/10 bg-forest/80 p-8 backdrop-blur">
        <span aria-hidden="true" className="absolute left-0 top-0 h-10 w-[3px] bg-crimson" />
        <div className="mb-8 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center border border-crimson font-display text-lg font-bold">SM</span>
          <div><p className="font-display text-xl font-semibold uppercase tracking-[0.15em]">Admin</p><p className="text-xs text-muted">Portfolio content management</p></div></div>
        <h1 className="mb-6 flex items-center gap-2 font-display text-3xl font-bold uppercase tracking-wide"><Lock size={22} className="text-crimson-text" aria-hidden="true" />Sign in</h1>
        {error && <p role="alert" className="mb-5 border-l-2 border-crimson bg-crimson/10 px-4 py-3 text-sm">{error}</p>}
        <div className="space-y-5">
          <div><label htmlFor="email" className={labelCls}>Email</label>
            <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!fieldErr.email} className={`${inputCls} ${fieldErr.email ? 'border-crimson' : ''}`} />
            {fieldErr.email && <p role="alert" className="mt-1.5 text-xs text-[#ff8a89]">{fieldErr.email}</p>}</div>
          <div><label htmlFor="password" className={labelCls}>Password</label>
            <div className="relative"><input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!fieldErr.password} className={`${inputCls} pr-11 ${fieldErr.password ? 'border-crimson' : ''}`} />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-soft hover:text-white">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
            {fieldErr.password && <p role="alert" className="mt-1.5 text-xs text-[#ff8a89]">{fieldErr.password}</p>}</div>
        </div>
        <Button type="submit" variant="primary" busy={busy} className="mt-7 w-full py-3.5">{busy ? 'Signing in…' : 'Sign in'}</Button>
      </form>
    </main>
  )
}
