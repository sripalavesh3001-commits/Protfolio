import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { experienceCopy } from '../config/site'
import { useExperiences } from '../api/content'
import { SectionState } from './AsyncState'
import Reveal from './Reveal'
import ExperienceCard from './experience/ExperienceCard'

const PREVIEW_LIMIT = 3

export default function ExperiencePreview() {
  const res = useExperiences()
  if (!res.data) return <SectionState id="experience-preview" loading={res.loading} error={res.error} onRetry={res.reload} />
  const list = res.data.slice(0, PREVIEW_LIMIT)
  if (list.length === 0) return null
  return (
    <section id="experience-preview" aria-labelledby="exp-preview-heading" className="relative overflow-hidden border-y border-white/5 bg-charcoal py-16 sm:py-20">
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-forest/60 to-transparent" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal className="mb-10 text-center">
          <h2 id="exp-preview-heading" className="text-[11px] uppercase tracking-[0.3em] text-crimson-text">{experienceCopy.label}</h2>
          <p className="mt-3 font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">{experienceCopy.heading} {experienceCopy.accent}</p>
          <p className="mx-auto mt-3 max-w-lg text-sm text-soft sm:text-base">{experienceCopy.previewSub}</p>
        </Reveal>
        <ul className="flex flex-wrap justify-center gap-5">
          {list.map((e, i) => <li key={e.id} className="w-full max-w-md sm:w-[24rem]"><ExperienceCard exp={e} variant="compact" delay={0.1 * i} /></li>)}
        </ul>
        <Reveal delay={0.2} className="mt-10 flex justify-center">
          <Link to="/experience" className="group inline-flex items-center justify-center gap-3 bg-crimson px-7 py-4 text-xs font-semibold uppercase tracking-[0.2em] transition hover:bg-[#c02524] hover:shadow-[0_0_30px_rgba(163,28,27,.5)]">
            {experienceCopy.previewCta} <ArrowRight size={16} className="transition-transform group-hover:translate-x-1.5" />
          </Link>
        </Reveal>
      </div>
    </section>
  )
}
