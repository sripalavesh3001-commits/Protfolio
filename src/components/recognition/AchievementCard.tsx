import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight, CalendarDays, Trophy } from 'lucide-react'
import { achCopy } from '../../config/site'
import type { Achievement } from '../../data/achievements'
import { formatDate } from '../../lib/experienceFormat'
import OptImg from '../OptImg'
import Reveal from '../Reveal'
import { rememberScroll } from '../ScrollManager'
import { achievementIcons } from './icons'

interface Props { item: Achievement; variant?: 'full' | 'compact'; delay?: number }

export default function AchievementCard({ item, variant = 'full', delay = 0 }: Props) {
  const Icon = achievementIcons[item.category]
  const compact = variant === 'compact'
  const cover = item.images?.[0]
  return (
    <Reveal delay={delay} className="h-full">
      <motion.div whileHover={{ y: -6 }} transition={{ duration: 0.3 }} className="h-full">
        <div className="group relative flex h-full flex-col overflow-hidden border border-white/10 bg-white/[0.03] transition-colors duration-300 hover:border-crimson/60">
          <span aria-hidden="true" className="absolute left-0 top-0 z-10 h-10 w-[3px] bg-crimson transition-all duration-500 group-hover:h-full" />
          <div className="relative aspect-[16/10] overflow-hidden bg-forest">
            {cover ? (
              <OptImg src={cover.src} alt={cover.alt} sizes="(min-width:1280px) 380px, (min-width:768px) 50vw, 100vw" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
            ) : (
              <div className="grid h-full w-full place-items-center bg-gradient-to-br from-forest to-charcoal">
                <Trophy size={48} className="text-crimson-text opacity-80" aria-hidden="true" />
              </div>
            )}
            {!compact && <span className="absolute left-4 top-4 flex items-center gap-2 bg-charcoal/90 px-3 py-1 text-[10px] uppercase tracking-[0.2em] backdrop-blur"><Icon size={14} aria-hidden="true" />{item.category}</span>}
          </div>
          <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
            {item.award && <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-crimson-text">{item.award}</p>}
            <h3 className="font-display text-2xl font-bold uppercase leading-tight tracking-wide">
              <Link to={`/achievements/${item.slug}`} onClick={rememberScroll} className="after:absolute after:inset-0 after:content-['']">{item.title}</Link>
            </h3>
            {(item.event || item.organizer) && <p className="text-sm text-soft">{[item.event, item.organizer].filter(Boolean).join(' · ')}</p>}
            {item.date && <p className="flex items-center gap-2 text-xs text-soft"><CalendarDays size={14} className="text-crimson-text" aria-hidden="true" />{formatDate(item.date)}</p>}
            {!compact && item.description && <p className="line-clamp-2 text-sm leading-relaxed text-soft">{item.description}</p>}
            <span className="mt-auto inline-flex items-center gap-2 pt-3 text-[11px] font-semibold uppercase tracking-[0.25em] text-crimson-text">
              {compact ? achCopy.cardCta : achCopy.detailsCta}
              <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </div>
        </div>
      </motion.div>
    </Reveal>
  )
}
