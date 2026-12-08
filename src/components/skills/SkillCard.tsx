import { useState } from 'react'
import { motion } from 'framer-motion'
import type { Skill } from '../../data/skills'
import OptImg from '../OptImg'
import Reveal from '../Reveal'
import Lightbox from '../media/Lightbox'
import { skillIcons } from './skillIcons'

interface SkillCardProps { skill: Skill; variant?: 'compact' | 'detailed'; delay?: number }

export default function SkillCard({ skill, variant = 'detailed', delay = 0 }: SkillCardProps) {
  const Icon = skillIcons[skill.icon]
  const detailed = variant === 'detailed'
  const [open, setOpen] = useState(false)
  return (
    <Reveal delay={delay} className="h-full">
      <motion.article whileHover={{ y: -5 }} transition={{ duration: 0.3 }}
        className={`group relative h-full overflow-hidden border border-white/10 bg-forest/70 transition-colors duration-300 hover:border-crimson/60 ${detailed ? 'p-6 sm:p-8' : 'p-5 sm:p-6'}`}>
        <span aria-hidden="true" className="absolute left-0 top-0 h-8 w-[3px] bg-crimson transition-all duration-500 group-hover:h-full" />
        <span aria-hidden="true" className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-crimson/15 blur-2xl transition-opacity duration-500 group-hover:opacity-100 sm:opacity-60" />
        <div className="relative flex items-start justify-between gap-4">
          {skill.image ? (
            <button type="button" onClick={() => setOpen(true)} aria-label={`View larger: ${skill.image.alt}`} className="h-16 w-16 shrink-0 cursor-zoom-in overflow-hidden border border-crimson/60 bg-charcoal">
              <OptImg src={skill.image.src} alt={skill.image.alt} widths={[128, 256, 384]} sizes="64px" className="h-full w-full object-contain p-1" />
            </button>
          ) : (
            <span className="grid h-12 w-12 place-items-center border border-crimson/60 bg-charcoal"><Icon size={22} className="text-crimson-text" aria-hidden="true" /></span>
          )}
          <span className="border border-white/15 px-3 py-1 text-[10px] uppercase tracking-[0.25em] text-soft">{skill.level}</span>
        </div>
        <p className="relative mt-6 text-[11px] uppercase tracking-[0.3em] text-crimson-text">{skill.category}</p>
        <h3 className={`relative mt-2 font-display font-bold uppercase tracking-wide ${detailed ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'}`}>{skill.name}</h3>
        <p className={`relative mt-4 leading-relaxed text-soft ${detailed ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'}`}>
          {detailed ? skill.description : skill.summary}
        </p>
      </motion.article>
      {open && skill.image && <Lightbox items={[skill.image]} index={0} onIndex={() => undefined} onClose={() => setOpen(false)} />}
    </Reveal>
  )
}
