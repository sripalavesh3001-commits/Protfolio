import { Link } from 'react-router-dom'
import { Download, FileText, Mail } from 'lucide-react'
import { resumeCopy } from '../config/site'
import { useResume } from '../api/content'
import Reveal from './Reveal'

const base = 'group inline-flex items-center justify-center gap-3 px-7 py-4 text-xs font-semibold uppercase tracking-[0.2em] transition'

export default function ResumeContactPreview() {
  const { data, loading } = useResume()
  const resume = data ?? undefined
  return (
    <section id="resume-contact-preview" aria-labelledby="rc-h" className="relative overflow-hidden border-y border-white/5 bg-charcoal py-16 sm:py-20">
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-forest/60 to-transparent" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-4xl px-5 text-center sm:px-8">
        <Reveal>
          <h2 id="rc-h" className="text-[11px] uppercase tracking-[0.3em] text-crimson-text">{resumeCopy.label} &amp; Contact</h2>
          <p className="mt-3 font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">{resumeCopy.previewHeading}</p>
          <p className="mx-auto mt-3 max-w-md text-sm text-soft sm:text-base">{resumeCopy.previewSub}</p>
        </Reveal>
        <Reveal delay={0.15} className="mt-10 flex flex-col items-stretch justify-center gap-4 sm:flex-row sm:flex-wrap">
          <Link to="/resume" className={`${base} bg-crimson hover:bg-[#c02524] hover:shadow-[0_0_30px_rgba(163,28,27,.5)]`}><FileText size={16} aria-hidden="true" />{resumeCopy.view}</Link>
          {loading ? (
            <span aria-hidden="true" className={`${base} border border-white/10 text-muted`}>Loading…</span>
          ) : resume ? (
            <a href={resume.fileUrl} download className={`${base} border border-white/30 hover:border-white hover:bg-white hover:text-charcoal`}>{resumeCopy.download} <Download size={16} aria-hidden="true" /></a>
          ) : (
            <span aria-disabled="true" title="Resume will be available soon" className={`${base} cursor-not-allowed border border-white/10 text-muted`}>Resume coming soon</span>
          )}
          <Link to="/contact" className={`${base} border border-white/30 hover:border-white hover:bg-white hover:text-charcoal`}><Mail size={16} aria-hidden="true" />{resumeCopy.contact}</Link>
        </Reveal>
      </div>
    </section>
  )
}
