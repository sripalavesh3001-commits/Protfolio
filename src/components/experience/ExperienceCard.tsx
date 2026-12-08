import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight, CalendarDays } from 'lucide-react'
import { experienceCopy } from '../../config/site'
import { getCategory, type Experience } from '../../data/experiences'
import { formatDuration } from '../../lib/experienceFormat'
import OptImg from '../OptImg'
import Reveal from '../Reveal'
import { rememberScroll } from '../ScrollManager'
import { experienceIcons } from './experienceIcons'

interface Props { exp: Experience; variant?: 'full' | 'compact'; delay?: number }

export default function ExperienceCard({ exp, variant = 'full', delay = 0 }: Props) {
  const Icon = experienceIcons[exp.type]
  const duration = formatDuration(exp)
  const professional = exp.category === 'professional'
  const accent = professional ? 'text-crimson-text' : 'text-white'
  const accentBg = professional ? 'bg-crimson' : 'bg-white'
  const hover = professional ? 'hover:border-crimson/60' : 'hover:border-white/50'
  const cover = exp.images?.[0]
  const compact = variant === 'compact'

  return (
    <Reveal delay={delay} className="h-full">
      <motion.div whileHover={{ y: -6 }} transition={{ duration: 0.3 }} className="h-full">
        <Link to={`/experience/${exp.slug}`} onClick={rememberScroll}
          className={`group relative flex h-full flex-col overflow-hidden border border-white/10 bg-white/[0.03] transition-colors duration-300 ${hover}`}>
          <span aria-hidden="true" className={`absolute left-0 top-0 z-10 h-10 w-[3px] transition-all duration-500 group-hover:h-full ${accentBg}`} />
          {!compact && (
            <div className="relative aspect-[16/9] overflow-hidden bg-forest">
              {cover ? (
                <OptImg src={cover.src} alt={cover.alt} sizes="(min-width:1280px) 380px, (min-width:768px) 50vw, 100vw" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              ) : (
                <div className="grid h-full w-full place-items-center" style={{ backgroundImage: 'linear-gradient(#fff1 1px,transparent 1px),linear-gradient(90deg,#fff1 1px,transparent 1px)', backgroundSize: '28px 28px' }}>
                  <Icon size={44} className={`${accent} opacity-70`} aria-hidden="true" />
                </div>
              )}
              <span className="absolute left-4 top-4 bg-charcoal/90 px-3 py-1 text-[10px] uppercase tracking-[0.25em] backdrop-blur">{exp.type}</span>
            </div>
          )}
          <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
            {compact && (
              <p className={`flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] ${accent}`}><Icon size={16} aria-hidden="true" />{getCategory(exp.category).title}</p>
            )}
            <p className="text-[10px] uppercase tracking-[0.25em] text-muted">{professional ? 'Organization' : 'Organizer'} · <span className="text-soft">{exp.organization}</span></p>
            <h3 className="font-display text-2xl font-bold uppercase leading-tight tracking-wide">{exp.title}</h3>
            {!compact && exp.role && <p className="text-sm text-soft">{exp.role}</p>}
            {compact ? (
              duration && <p className="flex items-center gap-2 text-xs text-soft"><CalendarDays size={14} className={accent} aria-hidden="true" />{duration}</p>
            ) : (
              <p className="flex items-center gap-2 text-xs text-soft"><CalendarDays size={14} className={accent} aria-hidden="true" />{duration ?? <span className="text-muted">Date not provided</span>}</p>
            )}
            {!compact && exp.overview && <p className="line-clamp-3 text-sm leading-relaxed text-soft">{exp.overview}</p>}
            <span className={`mt-auto inline-flex items-center gap-2 pt-3 text-[11px] font-semibold uppercase tracking-[0.25em] ${accent}`}>
              {compact ? experienceCopy.cardCta : experienceCopy.detailsCta}
              <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </div>
        </Link>
      </motion.div>
    </Reveal>
  )
}
