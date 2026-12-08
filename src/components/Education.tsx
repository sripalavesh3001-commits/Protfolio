import { education, educationCopy } from '../config/site'
import { Molecule } from './Background'
import EducationTimeline from './education/EducationTimeline'
import Reveal from './Reveal'

export default function Education() {
  return (
    <section id="education" aria-labelledby="education-heading" className="relative overflow-hidden bg-forest py-24 sm:py-28 lg:py-32">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal via-transparent to-charcoal" />
        <div className="absolute -right-40 top-1/3 h-[32rem] w-[32rem] rounded-full bg-crimson/10 blur-[140px]" />
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '64px 64px' }} />
        <Molecule className="-left-16 top-20 hidden w-[26rem] opacity-40 md:block" delay={1} />
      </div>
      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal className="mb-14 text-center lg:mb-20">
          <p className="mb-5 flex items-center justify-center gap-3 text-[11px] uppercase tracking-[0.3em] text-soft">
            <span className="h-px w-8 bg-crimson" />Education<span className="h-px w-8 bg-crimson" />
          </p>
          <h2 id="education-heading" className="font-display text-5xl font-bold uppercase leading-[0.95] sm:text-6xl xl:text-7xl">
            My <span className="text-crimson-text">Education</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base text-soft sm:text-lg">{educationCopy.fullSub}</p>
        </Reveal>
        <EducationTimeline entries={education} />
      </div>
    </section>
  )
}
