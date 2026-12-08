import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Download, ExternalLink, FileText } from 'lucide-react'
import { resumeCopy } from '../config/site'
import { useResume } from '../api/content'
import { ErrorNote, Spinner } from '../components/AsyncState'
import { formatDate } from '../lib/experienceFormat'
import { Molecule } from '../components/Background'
import Reveal from '../components/Reveal'
import EmptyState from '../components/recognition/EmptyState'

const btn = 'inline-flex items-center justify-center gap-3 px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] transition'

export default function ResumePage() {
  const res = useResume()
  const resume = res.data ?? undefined
  useEffect(() => {
    const prev = document.title
    document.title = 'Resume | Sripalavesh M'
    return () => { document.title = prev }
  }, [])
  return (
    <section aria-labelledby="resume-h" className="relative min-h-screen overflow-hidden bg-forest pb-24 pt-28 sm:pt-32">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal via-transparent to-charcoal" />
        <div className="absolute -right-40 top-20 h-[32rem] w-[32rem] rounded-full bg-crimson/10 blur-[140px]" />
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '64px 64px' }} />
        <Molecule className="-left-16 top-28 hidden w-[26rem] opacity-30 md:block" delay={1} />
      </div>
      <div className="relative z-10 mx-auto max-w-5xl px-5 sm:px-8">
        <Link to="/" className="group inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-soft transition hover:text-white">
          <ArrowLeft size={16} className="text-crimson-text transition-transform group-hover:-translate-x-1.5" />Back to Home
        </Link>
        <Reveal className="mb-12 mt-10 text-center">
          <p className="mb-5 flex items-center justify-center gap-3 text-[11px] uppercase tracking-[0.3em] text-soft"><span className="h-px w-8 bg-crimson" />{resumeCopy.label}<span className="h-px w-8 bg-crimson" /></p>
          <h1 id="resume-h" className="font-display text-5xl font-bold uppercase leading-[0.95] sm:text-6xl xl:text-7xl">{resumeCopy.heading} <span className="text-crimson-text">{resumeCopy.accent}</span></h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-soft sm:text-lg">{resume?.description ?? resumeCopy.sub}</p>
        </Reveal>

        {res.loading && !res.data ? <Spinner /> : res.error && !res.data ? <ErrorNote error={res.error} onRetry={res.reload} /> : resume ? (
          <Reveal amount={0.05}>
            <div className="border border-white/10 bg-charcoal/60">
              <div className="flex flex-col gap-5 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="flex items-center gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center border border-crimson/60 bg-charcoal"><FileText size={22} className="text-crimson-text" aria-hidden="true" /></span>
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-xl font-semibold uppercase tracking-wide sm:text-2xl">{resume.title}</h2>
                    {resume.lastUpdated && <p className="text-xs text-muted">Last updated: {formatDate(resume.lastUpdated)}</p>}
                  </div>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <a href={resume.fileUrl} download className={`${btn} bg-crimson hover:bg-[#c02524]`}><Download size={16} aria-hidden="true" />{resumeCopy.download}</a>
                  <a href={resume.fileUrl} target="_blank" rel="noopener noreferrer" className={`${btn} border border-white/30 hover:border-white hover:bg-white hover:text-charcoal`}><ExternalLink size={16} aria-hidden="true" />{resumeCopy.open}</a>
                </div>
              </div>
              <object data={`${resume.fileUrl}#view=FitH`} type="application/pdf" aria-label={`PDF preview: ${resume.title}`}
                className="block h-[70vh] min-h-[26rem] w-full bg-white/5 lg:h-[88vh]">
                <div className="grid h-full place-items-center p-8 text-center">
                  <p className="max-w-sm text-sm leading-relaxed text-soft">Your browser can’t display the PDF here. Please use the buttons above to <a className="text-white underline underline-offset-4" href={resume.fileUrl} target="_blank" rel="noopener noreferrer">open</a> or <a className="text-white underline underline-offset-4" href={resume.fileUrl} download>download</a> the resume.</p>
                </div>
              </object>
            </div>
          </Reveal>
        ) : (
          <Reveal amount={0.1}><EmptyState Icon={FileText} title={resumeCopy.emptyTitle} text={resumeCopy.emptyText} /></Reveal>
        )}
      </div>
    </section>
  )
}
