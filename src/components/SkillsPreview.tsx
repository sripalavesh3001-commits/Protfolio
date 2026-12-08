import { ArrowRight } from 'lucide-react'
import { skillsCopy } from '../config/site'
import { useSkills } from '../api/content'
import { PREVIEW_LIMIT } from '../data/skills'
import { SectionState } from './AsyncState'
import SkillCard from './skills/SkillCard'
import Reveal from './Reveal'

export default function SkillsPreview() {
  const res = useSkills()
  if (!res.data) return <SectionState id="skills-preview" loading={res.loading} error={res.error} onRetry={res.reload} />
  const preview = res.data.slice(0, PREVIEW_LIMIT)
  return (
    <section id="skills-preview" aria-labelledby="skills-preview-heading" className="relative overflow-hidden border-y border-white/5 bg-charcoal py-16 sm:py-20">
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-forest/60 to-transparent" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal className="mb-10 text-center">
          <h2 id="skills-preview-heading" className="text-[11px] uppercase tracking-[0.3em] text-crimson-text">{skillsCopy.previewHeading}</h2>
          <p className="mt-3 font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">{skillsCopy.previewSub}</p>
        </Reveal>
        <ul className="flex flex-wrap justify-center gap-5">
          {preview.map((s, i) => <li key={s.id} className="w-full max-w-md sm:w-[22rem]"><SkillCard skill={s} variant="compact" delay={0.1 * i} /></li>)}
        </ul>
        <Reveal delay={0.2} className="mt-10 flex justify-center">
          <a href="#skills" className="group inline-flex items-center justify-center gap-3 bg-crimson px-7 py-4 text-xs font-semibold uppercase tracking-[0.2em] transition hover:bg-[#c02524] hover:shadow-[0_0_30px_rgba(163,28,27,.5)]">
            {skillsCopy.previewCta} <ArrowRight size={16} className="transition-transform group-hover:translate-x-1.5" />
          </a>
        </Reveal>
      </div>
    </section>
  )
}
