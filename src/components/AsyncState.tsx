import { AlertTriangle, Loader2 } from 'lucide-react'
import type { ApiError } from '../api/client'

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex items-center justify-center gap-3 py-10 text-sm text-soft">
      <Loader2 size={18} className="animate-spin text-crimson-text" aria-hidden="true" />{label}
    </div>
  )
}

export function ErrorNote({ error, onRetry }: { error?: ApiError; onRetry?: () => void }) {
  return (
    <div role="alert" className="mx-auto flex max-w-xl flex-col items-center gap-3 border border-crimson/40 bg-crimson/10 px-6 py-8 text-center">
      <AlertTriangle size={22} className="text-crimson-text" aria-hidden="true" />
      <p className="text-sm text-white/90">{error?.message ?? 'This content could not be loaded.'}</p>
      {onRetry && <button type="button" onClick={onRetry} className="border border-white/30 px-5 py-2 text-[11px] uppercase tracking-[0.2em] transition hover:border-white hover:bg-white hover:text-charcoal">Try again</button>}
    </div>
  )
}

/** Keeps a Home section (and its scroll-spy id) in place while its data loads or fails. */
export function SectionState({ id, loading, error, onRetry, alt }: { id: string; loading: boolean; error?: ApiError; onRetry?: () => void; alt?: boolean }) {
  return (
    <section id={id} className={`border-y border-white/5 py-16 ${alt ? 'bg-forest' : 'bg-charcoal'}`}>
      <div className="mx-auto max-w-6xl px-5 sm:px-8">{loading ? <Spinner /> : <ErrorNote error={error} onRetry={onRetry} />}</div>
    </section>
  )
}

export function PageState({ loading, error, onRetry }: { loading: boolean; error?: ApiError; onRetry?: () => void }) {
  return <section className="grid min-h-screen place-items-center bg-forest px-5 pt-24">{loading ? <Spinner /> : <ErrorNote error={error} onRetry={onRetry} />}</section>
}
