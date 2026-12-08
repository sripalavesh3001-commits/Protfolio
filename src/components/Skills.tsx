import { skillsCopy } from '../config/site'
import { useSkills } from '../api/content'
import { groupSkillsByCategory } from '../data/skills'
import { SectionState } from './AsyncState'
import { Molecule } from './Background'
import Reveal from './Reveal'
import SkillCard from './skills/SkillCard'

export default function Skills() {
  const res = useSkills()
  if (!res.data) return <SectionState id="skills" loading={res.loading} error={res.error} onRetry={res.reload} />
  const groups = groupSkillsByCategory(res.data)
  return (
    <section id="skills" aria-labelledby="skills-heading" className="relative overflow-hidden bg-charcoal py-24 sm:py-28 lg:py-32">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -left-40 top-1/4 h-[30rem] w-[30rem] rounded-full bg-forest blur-[120px]" />
        <div className="absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-crimson/15 blur-[130px]" />
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '64px 64px', maskImage: 'radial-gradient(ellipse at 50% 40%,#000 10%,transparent 70%)', WebkitMaskImage: 'radial-gradient(ellipse at 50% 40%,#000 10%,transparent 70%)' }} />
        <Molecule className="-right-16 top-10 hidden w-[26rem] opacity-40 md:block" delay={2} />
      </div>
      <div className="relative z-10 mx-auto max-w-5xl px-5 sm:px-8">
        <Reveal className="mb-14 text-center lg:mb-16">
          <p className="mb-5 flex items-center justify-center gap-3 text-[11px] uppercase tracking-[0.3em] text-soft">
            <span className="h-px w-8 bg-crimson" />Skills<span className="h-px w-8 bg-crimson" />
          </p>
          <h2 id="skills-heading" className="font-display text-5xl font-bold uppercase leading-[0.95] sm:text-6xl xl:text-7xl">
            My <span className="text-crimson-text">Skills</span>
          </h2>
          <p className="mt-5 font-display text-2xl font-semibold tracking-wide text-soft sm:text-3xl">{skillsCopy.sub}</p>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-soft sm:text-base">{skillsCopy.intro}</p>
        </Reveal>
        <div className="space-y-14">
          {groups.map((g) => (
            <div key={g.category}>
              <Reveal x={-30} y={0} className="mb-6 flex items-center gap-4">
                <h3 className="text-xs uppercase tracking-[0.3em] text-white">{g.category}</h3>
                <span className="h-px flex-1 bg-white/10" />
                <span className="text-[10px] uppercase tracking-[0.25em] text-muted">{String(g.skills.length).padStart(2, '0')}</span>
              </Reveal>
              <ul className={`grid gap-6 ${g.skills.length > 1 ? 'md:grid-cols-2' : ''}`}>
                {g.skills.map((s, i) => <li key={s.id}><SkillCard skill={s} delay={0.08 * i} /></li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
