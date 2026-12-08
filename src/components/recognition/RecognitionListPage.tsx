import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, type LucideIcon } from 'lucide-react'
import type { ApiError } from '../../api/client'
import { ErrorNote, Spinner } from '../AsyncState'
import { Molecule } from '../Background'
import Reveal from '../Reveal'
import CategoryFilter from './CategoryFilter'
import EmptyState from './EmptyState'

interface Props<T extends { id: string; category: string }, C extends string> {
  label: string; heading: string; accent: string; sub: string; title: string
  items: T[]; categories: readonly C[]; noun: string; emptyText: string; EmptyIcon: LucideIcon
  renderCard: (item: T, index: number) => ReactNode
  loading?: boolean; error?: ApiError; onRetry?: () => void
}

/** Shared listing layout: header, category filter, card grid, and empty states. */
export default function RecognitionListPage<T extends { id: string; category: string }, C extends string>(p: Props<T, C>) {
  const [filter, setFilter] = useState<C | 'All'>('All')
  useEffect(() => {
    const prev = document.title
    document.title = `${p.title} | Sripalavesh M`
    return () => { document.title = prev }
  }, [p.title])
  const counts: Record<string, number> = {}
  p.items.forEach((i) => { counts[i.category] = (counts[i.category] ?? 0) + 1 })
  const shown = filter === 'All' ? p.items : p.items.filter((i) => i.category === filter)

  return (
    <section aria-labelledby="list-heading" className="relative min-h-screen overflow-hidden bg-forest pb-24 pt-28 sm:pt-32">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal via-transparent to-charcoal" />
        <div className="absolute -right-40 top-20 h-[32rem] w-[32rem] rounded-full bg-crimson/10 blur-[140px]" />
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '64px 64px' }} />
        <Molecule className="-left-16 top-28 hidden w-[26rem] opacity-30 md:block" delay={1} />
      </div>
      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        <Link to="/" className="group inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-soft transition hover:text-white">
          <ArrowLeft size={16} className="text-crimson-text transition-transform group-hover:-translate-x-1.5" />Back to Home
        </Link>
        <Reveal className="mb-10 mt-10 text-center">
          <p className="mb-5 flex items-center justify-center gap-3 text-[11px] uppercase tracking-[0.3em] text-soft"><span className="h-px w-8 bg-crimson" />{p.label}<span className="h-px w-8 bg-crimson" /></p>
          <h1 id="list-heading" className="font-display text-5xl font-bold uppercase leading-[0.95] sm:text-6xl xl:text-7xl">{p.heading} <span className="text-crimson-text">{p.accent}</span></h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-soft sm:text-lg">{p.sub}</p>
        </Reveal>
        <Reveal amount={0.1} className="mb-12">
          <CategoryFilter categories={p.categories} counts={counts} total={p.items.length} value={filter} onChange={setFilter} label={`Filter ${p.noun}s by category`} />
        </Reveal>
        <h2 className="sr-only">All {p.noun}s</h2>
        {p.loading ? <Spinner /> : p.error ? <ErrorNote error={p.error} onRetry={p.onRetry} /> : shown.length > 0 ? (
          <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{shown.map((it, i) => <li key={it.id}>{p.renderCard(it, i)}</li>)}</ul>
        ) : p.items.length === 0 ? (
          <Reveal amount={0.1}><EmptyState Icon={p.EmptyIcon} title={`No ${p.noun}s yet`} text={p.emptyText} /></Reveal>
        ) : (
          <EmptyState Icon={p.EmptyIcon} title={`No ${p.noun}s in this category`} text={`There are no ${p.noun}s under “${filter}” yet.`} />
        )}
      </div>
    </section>
  )
}
