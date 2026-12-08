import { Link } from 'react-router-dom'
import { ArrowRight, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import Reveal from './Reveal'
import EmptyState from './recognition/EmptyState'

interface Props { id: string; label: string; heading: string; sub: string; cta: string; to: string; emptyIcon: LucideIcon; emptyText: string; count: number; children: ReactNode; alt?: boolean }

/** Shared Home preview shell for Certifications and Achievements. */
export default function RecognitionPreview({ id, label, heading, sub, cta, to, emptyIcon, emptyText, count, children, alt }: Props) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className={`relative overflow-hidden border-y border-white/5 py-16 sm:py-20 ${alt ? 'bg-forest' : 'bg-charcoal'}`}>
      <div className={`pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t ${alt ? 'from-charcoal/60' : 'from-forest/60'} to-transparent`} aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal className="mb-10 text-center">
          <h2 id={`${id}-h`} className="text-[11px] uppercase tracking-[0.3em] text-crimson-text">{label}</h2>
          <p className="mt-3 font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">{heading}</p>
          <p className="mx-auto mt-3 max-w-lg text-sm text-soft sm:text-base">{sub}</p>
        </Reveal>
        {count > 0 ? <ul className="flex flex-wrap justify-center gap-5">{children}</ul>
          : <Reveal amount={0.1}><EmptyState Icon={emptyIcon} title="Coming soon" text={emptyText} /></Reveal>}
        <Reveal delay={0.2} className="mt-10 flex justify-center">
          <Link to={to} className="group inline-flex items-center justify-center gap-3 bg-crimson px-7 py-4 text-xs font-semibold uppercase tracking-[0.2em] transition hover:bg-[#c02524] hover:shadow-[0_0_30px_rgba(163,28,27,.5)]">
            {cta} <ArrowRight size={16} className="transition-transform group-hover:translate-x-1.5" />
          </Link>
        </Reveal>
      </div>
    </section>
  )
}
