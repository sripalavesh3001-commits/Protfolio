import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

const keyFor = (path: string) => `scrollY:${path}`

/** Call before navigating away from a list so Back can restore the position. */
export function rememberScroll() {
  try { sessionStorage.setItem(keyFor(window.location.pathname), String(window.scrollY)) } catch { /* ignore */ }
}

/** Hash links scroll to their section; new pages start at the top; going Back to Home restores position. */
export default function ScrollManager() {
  const { pathname, hash, key } = useLocation()
  const type = useNavigationType()
  useEffect(() => {
    if (hash) {
      const t = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 60)
      return () => window.clearTimeout(t)
    }
    let y = 0
    if (type === 'POP') {
      try { y = Number(sessionStorage.getItem(keyFor(pathname))) || 0 } catch { /* storage unavailable */ }
    }
    window.scrollTo({ top: y, left: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname, hash, key, type])
  return null
}
