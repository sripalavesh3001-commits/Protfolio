import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, GraduationCap, Factory, Inbox } from 'lucide-react'
import { experienceCopy } from '../config/site'
import { useExperiences } from '../api/content'
import { ErrorNote, Spinner } from '../components/AsyncState'
import { experienceCategories, type ExperienceCategoryId } from '../data/experiences'
import { Molecule } from '../components/Background'
import Reveal from '../components/Reveal'
import ExperienceCard from '../components/experience/ExperienceCard'

const categoryIcon = { professional: Factory, academic: GraduationCap } as const
const grid = { backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '64px 64px' }

export default function ExperiencePage() {
  const res = useExperiences()
  useEffect(() => {
    const prev = document.title
    document.title = 'Experience | Sripalavesh M'
    return () => { document.title = prev }
  }, [])
  return (
    <div className="relative overflow-hidden">
      <section aria-labelledby="experience-heading" className="relative bg-forest pb-16 pt-28 sm:pt-32">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute inset-0 bg-gradient-to-b from-charcoal via-transparent to-transparent" />
          <div className="absolute -right-40 top-20 h-[32rem] w-[32rem] rounded-full bg-crimson/10 blur-[140px]" />
          <div className="absolute inset-0 opacity-[0.05]" style={grid} />
          <Molecule className="-left-16 top-28 hidden w-[26rem] opacity-30 md:block" delay={1} />
        </div>
        <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
          <Link to="/" className="group inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-soft transition hover:text-white">
            <ArrowLeft size={16} className="text-crimson-text transition-transform group-hover:-translate-x-1.5" />Back to Home
          </Link>
          <Reveal className="mt-10 text-center">
            <p className="mb-5 flex items-center justify-center gap-3 text-[11px] uppercase tracking-[0.3em] text-soft"><span className="h-px w-8 bg-crimson" />{experienceCopy.label}<span className="h-px w-8 bg-crimson" /></p>
            <h1 id="experience-heading" className="font-display text-5xl font-bold uppercase leading-[0.95] sm:text-6xl xl:text-7xl">{experienceCopy.heading} <span className="text-crimson-text">{experienceCopy.accent}</span></h1>
            <p className="mx-auto mt-5 max-w-xl text-base text-soft sm:text-lg">{experienceCopy.sub}</p>
          </Reveal>
        </div>
      </section>

      {experienceCategories.map((c, i) => {
        const Icon = categoryIcon[c.id as ExperienceCategoryId]
        const list = (res.data ?? []).filter((e) => e.category === c.id)
        const first = i === 0
        return (
          <section key={c.id} id={c.id} aria-labelledby={`${c.id}-h`} className={`relative py-16 sm:py-20 ${first ? 'bg-forest' : 'bg-charcoal'}`}>
            <div className="pointer-events-none absolute inset-0 opacity-[0.04]" style={grid} aria-hidden="true" />
            <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
              <Reveal className={`mb-10 flex flex-col gap-5 border-t pt-8 sm:flex-row sm:items-start ${first ? 'border-crimson/50' : 'border-white/30'}`}>
                <span className="font-display text-6xl font-bold leading-none text-white/10 sm:text-7xl" aria-hidden="true">{c.number}</span>
                <div className="min-w-0">
                  <p className={`flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] ${first ? 'text-crimson-text' : 'text-white'}`}><Icon size={16} aria-hidden="true" />Category {c.number}</p>
                  <h2 id={`${c.id}-h`} className="mt-2 font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">{c.title}</h2>
                  <p className="mt-2 text-sm text-soft sm:text-base">{c.description}</p>
                  <ul className="mt-4 flex flex-wrap gap-2">{c.types.map((t) => <li key={t} className="border border-white/15 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-soft">{t}</li>)}</ul>
                </div>
              </Reveal>
              {res.loading && !res.data ? <Spinner /> : res.error && !res.data ? <ErrorNote error={res.error} onRetry={res.reload} /> : list.length > 0 ? (
                <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {list.map((e, k) => <li key={e.id}><ExperienceCard exp={e} delay={0.08 * k} /></li>)}
                </ul>
              ) : (
                <Reveal amount={0.1}>
                  <div className="flex items-center gap-4 border border-dashed border-white/20 p-6 text-sm text-muted">
                    <Inbox size={22} aria-hidden="true" className="shrink-0" />No entries have been added to this category yet.
                  </div>
                </Reveal>
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}
