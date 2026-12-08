import { motion } from 'framer-motion'
import type { EducationEntry } from '../../config/site'

interface EducationCardProps { entry: EducationEntry; index: number }

export default function EducationCard({ entry, index }: EducationCardProps) {
  const { current } = entry
  return (
    <motion.article whileHover={{ y: -5 }} transition={{ duration: 0.3 }}
      className={`group relative border p-6 transition-colors duration-300 sm:p-8 ${current
        ? 'border-crimson/70 bg-forest shadow-[0_0_60px_rgba(163,28,27,.22)]'
        : 'border-white/10 bg-white/[0.03] hover:border-crimson/50 hover:bg-forest/60'}`}>
      <span aria-hidden="true" className="absolute left-0 top-0 h-8 w-[3px] bg-crimson transition-all duration-500 group-hover:h-full" />
      <span aria-hidden="true" data-n={`0${index + 1}`} className="pointer-events-none absolute right-5 top-3 font-display text-5xl font-bold text-white/[0.05] before:content-[attr(data-n)] sm:text-6xl" />
      <p className="text-[11px] uppercase tracking-[0.3em] text-crimson-text">{entry.stage}</p>
      <h3 className={`mt-3 font-display font-bold uppercase leading-tight tracking-wide ${current ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'}`}>{entry.institution}</h3>
      {current && (
        <p className="mt-4 inline-flex items-center gap-2 border border-crimson/60 px-3 py-1 text-[10px] uppercase tracking-[0.25em]">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-crimson opacity-75 motion-reduce:animate-none" /><span className="relative h-2 w-2 rounded-full bg-crimson" /></span>
          Current education
        </p>
      )}
      <p className="mt-5 text-sm leading-relaxed text-soft sm:text-base">{entry.description}</p>
      <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
        {entry.details.map((d) => (
          <div key={d.label} className="min-w-0">
            <dt className="text-[10px] uppercase tracking-[0.25em] text-muted">{d.label}</dt>
            <dd className="mt-1 break-words text-sm font-medium sm:text-base">{d.value}</dd>
          </div>
        ))}
      </dl>
    </motion.article>
  )
}
