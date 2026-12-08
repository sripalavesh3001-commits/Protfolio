import type { ReactNode } from 'react'
import Reveal from '../Reveal'

export function DetailBlock({ n, id, heading, children }: { n: number; id: string; heading: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28">
      <Reveal amount={0.5} y={18}>
        <p className="font-display text-sm font-bold tracking-[0.3em] text-crimson-text">{String(n).padStart(2, '0')}</p>
        <h2 id={`${id}-h`} className="mt-1 font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">{heading}</h2>
      </Reveal>
      <Reveal amount={0.05} y={18} className="mt-6">{children}</Reveal>
    </section>
  )
}

export const Bullets = ({ items }: { items: string[] }) => (
  <ul className="space-y-3">{items.map((t) => <li key={t} className="flex gap-3 text-sm leading-relaxed text-soft sm:text-base"><span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 bg-crimson" />{t}</li>)}</ul>
)

export const Paragraph = ({ text }: { text: string }) => <p className="text-sm leading-relaxed text-soft sm:text-base">{text}</p>

export const Chips = ({ items }: { items: string[] }) => (
  <ul className="flex flex-wrap gap-2">{items.map((t) => <li key={t} className="border border-crimson/50 px-4 py-2 text-xs uppercase tracking-[0.15em]">{t}</li>)}</ul>
)

export function DetailBackground() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="absolute inset-0 bg-gradient-to-b from-charcoal via-transparent to-charcoal" />
      <div className="absolute -right-40 top-40 h-[32rem] w-[32rem] rounded-full bg-crimson/10 blur-[140px]" />
      <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '64px 64px' }} />
    </div>
  )
}
