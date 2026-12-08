import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError, request, setCsrfToken } from '../api/client'
import { clearContentCache } from '../api/useResource'

interface Admin { id: string; email: string; name: string }
interface AuthCtx { status: 'loading' | 'authed' | 'anon'; admin: Admin | null; login: (email: string, password: string) => Promise<void>; logout: () => Promise<void>; setName: (n: string) => void }
const Ctx = createContext<AuthCtx | null>(null)
export const useAuth = () => { const c = useContext(Ctx); if (!c) throw new Error('useAuth outside AuthProvider'); return c }

/** Session lives in an HttpOnly cookie. Nothing secret is stored in the browser; only the CSRF token is kept in memory. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthCtx['status']>('loading')
  const [admin, setAdmin] = useState<Admin | null>(null)

  const apply = useCallback((a: Admin, csrf: string) => { setCsrfToken(csrf); setAdmin(a); setStatus('authed') }, [])
  const clear = useCallback(() => { setCsrfToken(''); setAdmin(null); setStatus('anon') }, [])

  useEffect(() => {
    request<{ admin: Admin; csrfToken: string }>('GET', '/api/auth/me', { admin: true }).then((d) => apply(d.admin, d.csrfToken)).catch(() => clear())
    const on = () => clear()
    window.addEventListener('admin:unauthorized', on)
    return () => window.removeEventListener('admin:unauthorized', on)
  }, [apply, clear])

  const value = useMemo<AuthCtx>(() => ({
    status, admin,
    async login(email, password) {
      const d = await request<{ admin: Admin; csrfToken: string }>('POST', '/api/auth/login', { body: { email, password }, admin: true })
      apply(d.admin, d.csrfToken)
    },
    async logout() {
      try { await request('POST', '/api/auth/logout', { admin: true }) } catch (e) { if (!(e instanceof ApiError)) throw e }
      clearContentCache(); clear()
    },
    setName: (n) => setAdmin((a) => (a ? { ...a, name: n } : a)),
  }), [status, admin, apply, clear])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
