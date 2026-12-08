import { projectsCopy } from '../config/site'
import { useProjects } from '../api/content'
import { SectionState } from './AsyncState'
import { Molecule } from './Background'
import Reveal from './Reveal'
import ProjectCard from './projects/ProjectCard'

export default function Projects() {
  const res = useProjects()
  if (!res.data) return <SectionState id="projects" alt loading={res.loading} error={res.error} onRetry={res.reload} />
  const list = res.data
  return (
    <section id="projects" aria-labelledby="projects-heading" className="relative overflow-hidden bg-forest py-24 sm:py-28 lg:py-32">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal via-transparent to-charcoal" />
        <div className="absolute -left-40 top-1/3 h-[30rem] w-[30rem] rounded-full bg-crimson/10 blur-[140px]" />
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '64px 64px' }} />
        <Molecule className="-right-16 top-10 hidden w-[26rem] opacity-40 md:block" delay={2} />
      </div>
      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="mb-14 text-center lg:mb-16">
          <p className="mb-5 flex items-center justify-center gap-3 text-[11px] uppercase tracking-[0.3em] text-soft">
            <span className="h-px w-8 bg-crimson" />{projectsCopy.label}<span className="h-px w-8 bg-crimson" />
          </p>
          <h2 id="projects-heading" className="font-display text-5xl font-bold uppercase leading-[0.95] sm:text-6xl xl:text-7xl">
            {projectsCopy.heading} <span className="text-crimson-text">{projectsCopy.accent}</span>
          </h2>
          <p className="mt-5 text-base text-soft sm:text-lg">{projectsCopy.sub}</p>
        </Reveal>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p, i) => <li key={p.id}><ProjectCard project={p} delay={0.1 * i} /></li>)}
        </ul>
      </div>
    </section>
  )
}
