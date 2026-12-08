import { motion } from 'framer-motion'
import { Building2, Globe, GraduationCap, Landmark, MapPin, User, type LucideIcon } from 'lucide-react'
import { about, type InfoKey } from '../config/site'
import { Molecule } from './Background'
import InfoCard from './about/InfoCard'
import LocationCard from './about/LocationCard'
import ProfileVisual from './ProfileVisual'
import Reveal from './Reveal'

const icons: Record<InfoKey, LucideIcon> = {
  name: User, hometown: MapPin, district: Landmark, location: Globe, education: GraduationCap, institution: Building2,
}
const ease = [0.22, 1, 0.36, 1] as const

const Line = ({ children, delay, className = '' }: { children: string; delay: number; className?: string }) => (
  <span className="block overflow-hidden">
    <motion.span className={`block ${className}`} initial={{ y: '110%' }} whileInView={{ y: 0 }} viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: 0.8, delay, ease }}>{children}</motion.span>
  </span>
)

export default function About() {
  return (
    <section id="about" aria-labelledby="about-heading" className="relative overflow-hidden bg-charcoal py-24 sm:py-28 lg:py-32">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -left-40 top-1/4 h-[32rem] w-[32rem] rounded-full bg-forest blur-[120px]" />
        <div className="absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-crimson/15 blur-[130px]" />
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '64px 64px', maskImage: 'radial-gradient(ellipse at 40% 40%,#000 10%,transparent 70%)', WebkitMaskImage: 'radial-gradient(ellipse at 40% 40%,#000 10%,transparent 70%)' }} />
        <Molecule className="-right-16 top-10 hidden w-[26rem] opacity-50 md:block" delay={2} />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 xl:pl-16">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left: portrait */}
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="relative px-4 pt-4 sm:px-8 sm:pt-8">
              {(['left-0 top-0 border-l border-t', 'right-0 top-0 border-r border-t', 'bottom-0 left-0 border-b border-l', 'bottom-0 right-0 border-b border-r'] as const).map((c) => (
                <span key={c} aria-hidden="true" className={`absolute h-10 w-10 border-crimson ${c}`} />
              ))}
              <div className="absolute inset-x-6 top-1/3 h-2/3 rounded-full bg-forest blur-[70px]" aria-hidden="true" />
              <ProfileVisual inView />
            </div>
            <Reveal delay={0.4} className="absolute -bottom-5 left-1/2 -translate-x-1/2 sm:left-auto sm:right-0 sm:translate-x-0">
              <p className="whitespace-nowrap border border-crimson/60 bg-charcoal/90 px-4 py-2 text-[10px] uppercase tracking-[0.25em] backdrop-blur">
                B.Tech · Chemical Engineering
              </p>
            </Reveal>
          </div>

          {/* Right: introduction */}
          <div className="mt-4 lg:mt-0">
            <Reveal>
              <p className="mb-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-soft">
                <span className="h-px w-8 bg-crimson" />{about.label}
              </p>
            </Reveal>
            <h2 id="about-heading" className="font-display text-5xl font-bold uppercase leading-[0.95] sm:text-6xl xl:text-7xl">
              <Line delay={0.05}>{about.headingTop}</Line>
              <Line delay={0.18} className="text-crimson-text">{about.headingAccent}</Line>
            </h2>
            <Reveal delay={0.1}><p className="mt-6 font-display text-2xl font-semibold tracking-wide text-soft sm:text-3xl">{about.subheading}</p></Reveal>
            <Reveal delay={0.2}><p className="mt-4 max-w-xl text-sm leading-relaxed text-soft sm:text-base">{about.intro}</p></Reveal>
            <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4">
              {about.info.map((it, i) => (
                <li key={it.key} className="min-w-0"><InfoCard label={it.label} value={it.value} Icon={icons[it.key]} delay={0.05 * i} /></li>
              ))}
            </ul>
          </div>
        </div>

        {/* Journey + location */}
        <div className="mt-16 grid gap-6 lg:mt-24 lg:grid-cols-5">
          <Reveal className="lg:col-span-3">
            <div className="relative h-full border border-white/10 bg-white/[0.03] p-6 sm:p-8">
              <span aria-hidden="true" className="absolute left-0 top-0 h-full w-[3px] bg-crimson" />
              <p className="text-[11px] uppercase tracking-[0.3em] text-crimson-text">{about.journeyTitle}</p>
              <p className="mt-4 text-base leading-relaxed text-white/90 sm:text-lg">{about.journey}</p>
            </div>
          </Reveal>
          <Reveal className="lg:col-span-2" delay={0.15}><LocationCard /></Reveal>
        </div>
      </div>
    </section>
  )
}
