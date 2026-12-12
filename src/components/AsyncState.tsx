import { AlertTriangle } from 'lucide-react'
import type { ApiError } from '../api/client'

function SkeletonBlocks({ page = false, label = 'Loading content…' }: { page?: boolean; label?: string }) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className={page ? 'mx-auto w-full max-w-6xl px-5 pb-20 pt-32 sm:px-8' : 'py-10'}>
      <span className="sr-only">{label}</span>
      {page ? (
        <div className="grid min-h-[55vh] items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6">
            <div className="h-3 w-32 animate-pulse bg-crimson/40" />
            <div className="h-12 w-4/5 animate-pulse bg-white/10 sm:h-16" />
            <div className="h-12 w-3/5 animate-pulse bg-white/10 sm:h-16" />
            <div className="max-w-xl space-y-3 pt-3">
              <div className="h-3 w-full animate-pulse bg-white/10" />
              <div className="h-3 w-11/12 animate-pulse bg-white/10" />
              <div className="h-3 w-2/3 animate-pulse bg-white/10" />
            </div>
            <div className="flex gap-3 pt-2"><div className="h-11 w-32 animate-pulse bg-white/10" /><div className="h-11 w-28 animate-pulse bg-white/5" /></div>
          </div>
          <div className="mx-auto aspect-square w-full max-w-sm animate-pulse border border-white/5 bg-white/[0.035]" />
        </div>
      ) : (
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mb-8 space-y-3"><div className="h-2.5 w-24 animate-pulse bg-crimson/40" /><div className="h-8 w-56 max-w-full animate-pulse bg-white/10" /></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => <div key={item} className="space-y-4 border border-white/5 bg-white/[0.025] p-5">
              <div className="aspect-[16/9] animate-pulse bg-white/[0.07]" />
              <div className="h-4 w-2/3 animate-pulse bg-white/10" />
              <div className="h-3 w-full animate-pulse bg-white/[0.07]" />
              <div className="h-3 w-4/5 animate-pulse bg-white/[0.07]" />
            </div>)}
          </div>
        </div>
      )}
    </div>
  )
}

export function Spinner({ label = 'Loading content…' }: { label?: string }) {
  return <SkeletonBlocks label={label} />
}

export function PageSkeleton({ label = 'Loading page…' }: { label?: string }) {
  return <SkeletonBlocks page label={label} />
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
  return <section className="min-h-screen bg-forest">{loading ? <PageSkeleton /> : <div className="grid min-h-[70vh] place-items-center px-5 pt-24"><ErrorNote error={error} onRetry={onRetry} /></div>}</section>
}
