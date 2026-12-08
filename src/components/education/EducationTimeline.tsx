import { useRef } from 'react'
import { motion, useReducedMotion, useScroll } from 'framer-motion'
import type { EducationEntry } from '../../config/site'
import Reveal from '../Reveal'
import EducationCard from './EducationCard'
import { educationIcons } from './icons'

export default function EducationTimeline({ entries }: { entries: EducationEntry[] }) {
  const ref = useRef<HTMLOListElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 60%'] })
  return (
    <ol ref={ref} className="relative space-y-12 lg:space-y-16">
      <span aria-hidden="true" className="absolute bottom-0 left-6 top-0 w-px -translate-x-1/2 bg-white/10 lg:left-1/2" />
      <motion.span aria-hidden="true" style={{ scaleY: reduce ? 1 : scrollYProgress, originY: 0 }}
        className="absolute bottom-0 left-6 top-0 w-px -translate-x-1/2 bg-crimson shadow-[0_0_12px_rgba(163,28,27,.8)] lg:left-1/2" />
      {entries.map((entry, i) => {
        const Icon = educationIcons[entry.icon]
        const right = i % 2 === 1
        return (
          <li key={entry.id} className="relative pl-16 lg:grid lg:grid-cols-2 lg:pl-0">
            <span className={`absolute left-6 top-6 z-10 grid -translate-x-1/2 place-items-center rounded-full border-2 border-crimson lg:left-1/2 ${entry.current ? 'h-14 w-14 bg-crimson' : 'h-12 w-12 bg-charcoal'}`}>
              {entry.current && <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full border border-crimson motion-reduce:animate-none" />}
              <Icon size={entry.current ? 24 : 20} aria-hidden="true" />
            </span>
            <Reveal x={right ? 40 : -40} className={right ? 'lg:col-start-2 lg:pl-16' : 'lg:col-start-1 lg:pr-16'}>
              <EducationCard entry={entry} index={i} />
            </Reveal>
          </li>
        )
      })}
    </ol>
  )
}
