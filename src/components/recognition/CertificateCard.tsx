import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight, CalendarDays, FileCheck2 } from 'lucide-react'
import { certCopy } from '../../config/site'
import type { Certification } from '../../data/certifications'
import { formatDate } from '../../lib/experienceFormat'
import OptImg from '../OptImg'
import Reveal from '../Reveal'
import { rememberScroll } from '../ScrollManager'
import { certificationIcons } from './icons'

interface Props { cert: Certification; variant?: 'full' | 'compact'; delay?: number }

export default function CertificateCard({ cert, variant = 'full', delay = 0 }: Props) {
  const Icon = certificationIcons[cert.category]
  const compact = variant === 'compact'
  return (
    <Reveal delay={delay} className="h-full">
      <motion.div whileHover={{ y: -6 }} transition={{ duration: 0.3 }} className="h-full">
        <div className="group relative flex h-full flex-col overflow-hidden border border-white/10 bg-white/[0.03] transition-colors duration-300 hover:border-crimson/60">
          <span aria-hidden="true" className="absolute left-0 top-0 z-10 h-10 w-[3px] bg-crimson transition-all duration-500 group-hover:h-full" />
          <div className="relative aspect-[16/10] overflow-hidden bg-forest">
            {cert.image ? (
              <OptImg src={cert.image.src} alt={cert.image.alt} sizes="(min-width:1280px) 380px, (min-width:768px) 50vw, 100vw" className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105" />
            ) : (
              <div className="grid h-full w-full place-items-center" style={{ backgroundImage: 'linear-gradient(#fff1 1px,transparent 1px),linear-gradient(90deg,#fff1 1px,transparent 1px)', backgroundSize: '28px 28px' }}>
                <FileCheck2 size={44} className="text-crimson-text opacity-70" aria-hidden="true" />
              </div>
            )}
            {!compact && <span className="absolute left-4 top-4 flex items-center gap-2 bg-charcoal/90 px-3 py-1 text-[10px] uppercase tracking-[0.2em] backdrop-blur"><Icon size={14} aria-hidden="true" />{cert.category}</span>}
          </div>
          <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
            <p className="text-[10px] uppercase tracking-[0.25em] text-muted">Issued by · <span className="text-soft">{cert.issuer}</span></p>
            <h3 className="font-display text-2xl font-bold uppercase leading-tight tracking-wide">
              <Link to={`/certifications/${cert.slug}`} onClick={rememberScroll} className="after:absolute after:inset-0 after:content-['']">{cert.title}</Link>
            </h3>
            {cert.issueDate && <p className="flex items-center gap-2 text-xs text-soft"><CalendarDays size={14} className="text-crimson-text" aria-hidden="true" />{formatDate(cert.issueDate)}</p>}
            {!compact && cert.description && <p className="line-clamp-2 text-sm leading-relaxed text-soft">{cert.description}</p>}
            <div className="mt-auto flex items-center justify-between gap-3 pt-3">
              <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-crimson-text">
                {compact ? certCopy.cardCta : certCopy.detailsCta}
                <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden="true" />
              </span>
              {!compact && cert.file && (
                <a href={cert.file.url} target="_blank" rel="noopener noreferrer" className="relative z-10 text-[10px] uppercase tracking-[0.2em] text-soft underline-offset-4 hover:text-white hover:underline">
                  View Certificate
                </a>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </Reveal>
  )
}
