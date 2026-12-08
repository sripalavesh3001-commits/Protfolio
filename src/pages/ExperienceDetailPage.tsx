import { useEffect, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, FileText } from 'lucide-react'
import { experienceCopy } from '../config/site'
import { useExperience } from '../api/content'
import { useMetaDescription } from '../lib/useMeta'
import { PageState } from '../components/AsyncState'
import { getCategory, type Experience } from '../data/experiences'
import { formatDuration } from '../lib/experienceFormat'
import { Molecule } from '../components/Background'
import OptImg from '../components/OptImg'
import Reveal from '../components/Reveal'
import { experienceIcons } from '../components/experience/experienceIcons'

const Back = () => (
  <Link to="/experience" className="group inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-soft transition hover:text-white">
    <ArrowLeft size={16} className="text-crimson-text transition-transform group-hover:-translate-x-1.5" />{experienceCopy.back}
  </Link>
)

function Block({ n, id, heading, children }: { n: number; id: string; heading: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28">
      <Reveal amount={0.5} y={18}>
        <p className="font-display text-sm font-bold tracking-[0.3em] text-crimson-text">{String(n).padStart(2, '0')}</p>
        <h2 id={`${id}-h`} className="mt-1 font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">{heading}</h2>
      </Reveal>
      <Reveal amount={0.05} y={18} className="mt-6">{children}</Reveal>
    </section>
  )
}
const Bullets = ({ items }: { items: string[] }) => (
  <ul className="space-y-3">{items.map((t) => <li key={t} className="flex gap-3 text-sm leading-relaxed text-soft sm:text-base"><span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 bg-crimson" />{t}</li>)}</ul>
)

/** Labels of information that has not been provided (shown only for preliminary entries). */
function missingFields(e: Experience): string[] {
  const m: string[] = []
  if (!e.startDate) m.push('Dates / duration')
  if (!e.activities?.length) m.push('Activities and responsibilities')
  if (!e.technicalExposure?.length) m.push('Technical exposure')
  if (!e.learned?.length) m.push('Processes, equipment, or technologies learned')
  if (!e.skillsDeveloped?.length) m.push('Skills developed')
  if (!e.keyLearnings?.length) m.push('Key learnings')
  return m
}

export default function ExperienceDetailPage() {
  const { slug = '' } = useParams()
  const res = useExperience(slug)
  const exp = res.data
  useMetaDescription(exp ? exp.overview ?? `${exp.type} at ${exp.organization} — experience of Sripalavesh M.` : undefined)
  useEffect(() => {
    const prev = document.title
    document.title = exp ? `${exp.title} | Sripalavesh M` : 'Experience not found | Sripalavesh M'
    return () => { document.title = prev }
  }, [exp])

  if (res.loading && !exp) return <PageState loading />
  if (res.error && res.error.status !== 404) return <PageState loading={false} error={res.error} onRetry={res.reload} />
  if (!exp)
    return (
      <section className="grid min-h-screen place-items-center bg-forest px-5 pt-24 text-center">
        <div><h1 className="font-display text-5xl font-bold uppercase">Experience not found</h1>
          <p className="mt-4 text-soft">This experience does not exist.</p><div className="mt-8 flex justify-center"><Back /></div></div>
      </section>
    )

  const Icon = experienceIcons[exp.type]
  const duration = formatDuration(exp)
  const cat = getCategory(exp.category)
  const cover = exp.images?.[0]
  const gallery = exp.images && exp.images.length > 1 ? exp.images.slice(1) : exp.images && exp.images.length === 1 ? [] : []
  const facts = [
    { label: exp.category === 'professional' ? 'Organization' : 'Institution / Organizer', value: exp.organization },
    exp.role ? { label: 'Role / Position', value: exp.role } : null,
    { label: 'Category', value: cat.title },
    { label: 'Experience type', value: exp.type },
    { label: 'Duration', value: duration ?? 'Not provided' },
  ].filter(Boolean) as { label: string; value: string }[]
  const missing = exp.status === 'preliminary' ? missingFields(exp) : []

  const blocks: { id: string; heading: string; body: ReactNode }[] = []
  if (exp.overview) blocks.push({ id: 'overview', heading: 'Overview', body: <p className="text-sm leading-relaxed text-soft sm:text-base">{exp.overview}</p> })
  if (exp.activities?.length) blocks.push({ id: 'activities', heading: 'Activities & Responsibilities', body: <Bullets items={exp.activities} /> })
  if (exp.technicalExposure?.length) blocks.push({ id: 'exposure', heading: 'Technical Exposure', body: <Bullets items={exp.technicalExposure} /> })
  if (exp.learned?.length) blocks.push({ id: 'learned', heading: 'Processes, Equipment & Technologies', body: (
    <ul className="grid gap-3 sm:grid-cols-2">{exp.learned.map((t) => <li key={t} className="border border-white/10 bg-white/[0.03] p-4 text-sm text-soft transition-colors hover:border-crimson/60">{t}</li>)}</ul>) })
  if (exp.skillsDeveloped?.length) blocks.push({ id: 'skills', heading: 'Skills Developed', body: (
    <ul className="flex flex-wrap gap-2">{exp.skillsDeveloped.map((t) => <li key={t} className="border border-crimson/50 px-4 py-2 text-xs uppercase tracking-[0.15em]">{t}</li>)}</ul>) })
  if (exp.keyLearnings?.length) blocks.push({ id: 'learnings', heading: 'Key Learnings', body: <Bullets items={exp.keyLearnings} /> })
  if (gallery.length) blocks.push({ id: 'gallery', heading: 'Gallery', body: (
    <ul className="grid gap-4 sm:grid-cols-2">{gallery.map((g) => (
      <li key={g.src}><figure><OptImg src={g.src} alt={g.alt} sizes="(min-width:640px) 360px, 100vw" className="aspect-[4/3] w-full border border-white/10 object-cover" />
        {g.caption && <figcaption className="mt-2 text-xs text-muted">{g.caption}</figcaption>}</figure></li>))}</ul>) })
  if (exp.documents?.length) blocks.push({ id: 'documents', heading: 'Supporting Documents', body: (
    <ul className="space-y-3">{exp.documents.map((d) => (
      <li key={d.url}><a href={d.url} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-3 border border-white/15 px-4 py-3 text-sm transition hover:border-crimson">
        <FileText size={16} className="text-crimson-text" aria-hidden="true" />{d.title}<ExternalLink size={14} className="text-muted transition group-hover:text-white" aria-hidden="true" /></a></li>))}</ul>) })

  return (
    <article aria-labelledby="exp-title" className="relative min-h-screen overflow-hidden bg-forest pb-24 pt-28 sm:pt-32">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal via-transparent to-charcoal" />
        <div className="absolute -right-40 top-40 h-[32rem] w-[32rem] rounded-full bg-crimson/10 blur-[140px]" />
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '64px 64px' }} />
        <Molecule className="-left-16 top-24 hidden w-[26rem] opacity-30 md:block" delay={1} />
      </div>
      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        <Back />
        <header className={`mt-10 grid items-center gap-10 ${cover ? 'lg:grid-cols-2 lg:gap-14' : ''}`}>
          <Reveal>
            <p className="flex items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-crimson-text"><Icon size={16} aria-hidden="true" />{exp.type}</p>
            <h1 id="exp-title" className="mt-5 font-display text-4xl font-bold uppercase leading-[1] sm:text-5xl xl:text-6xl">{exp.title}</h1>
            <p className="mt-4 text-base text-soft sm:text-lg">{exp.organization}{exp.role ? ` · ${exp.role}` : ''}</p>
            {exp.status === 'preliminary' && <span className="mt-5 inline-block border border-crimson/60 px-3 py-1 text-[10px] uppercase tracking-[0.25em]">Preliminary entry</span>}
          </Reveal>
          {cover && <Reveal delay={0.15}><OptImg eager src={cover.src} alt={cover.alt} sizes="(min-width:1024px) 520px, 100vw" className="aspect-[4/3] w-full border border-white/10 object-cover" /></Reveal>}
        </header>

        <Reveal className="mt-12" amount={0.1}>
          <dl className="grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {facts.map((f) => (
              <div key={f.label} className="bg-charcoal p-5">
                <dt className="text-[10px] uppercase tracking-[0.25em] text-muted">{f.label}</dt>
                <dd className={`mt-1 text-sm font-medium sm:text-base ${f.value === 'Not provided' ? 'text-muted' : ''}`}>{f.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        {exp.notice && <Reveal className="mt-6" amount={0.1}><p className="border-l-2 border-crimson bg-crimson/10 px-4 py-3 text-sm text-white/90">{exp.notice}</p></Reveal>}

        <div className="mt-16 max-w-3xl space-y-16">
          {blocks.map((b, i) => <Block key={b.id} n={i + 1} id={b.id} heading={b.heading}>{b.body}</Block>)}
          {missing.length > 0 && (
            <Reveal amount={0.1}>
              <div className="border border-dashed border-white/20 p-6">
                <p className="text-[10px] uppercase tracking-[0.25em] text-muted">Not provided yet</p>
                <ul className="mt-3 space-y-1 text-sm text-soft">{missing.map((m) => <li key={m}>— {m}</li>)}</ul>
              </div>
            </Reveal>
          )}
        </div>

        <Reveal className="mt-20" amount={0.2}><div className="border-t border-white/10 pt-8"><Back /></div></Reveal>
      </div>
    </article>
  )
}
