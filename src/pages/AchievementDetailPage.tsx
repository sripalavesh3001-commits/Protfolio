import { useEffect, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, FileText } from 'lucide-react'
import { achCopy } from '../config/site'
import { useAchievement } from '../api/content'
import { useMetaDescription } from '../lib/useMeta'
import { PageState } from '../components/AsyncState'
import { formatDate } from '../lib/experienceFormat'
import Reveal from '../components/Reveal'
import { Bullets, DetailBackground, DetailBlock, Paragraph } from '../components/detail/DetailBlock'
import ZoomableImage from '../components/recognition/ImageLightbox'
import { achievementIcons } from '../components/recognition/icons'

const Back = () => (
  <Link to="/achievements" className="group inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-soft transition hover:text-white">
    <ArrowLeft size={16} className="text-crimson-text transition-transform group-hover:-translate-x-1.5" />{achCopy.back}
  </Link>
)

export default function AchievementDetailPage() {
  const { slug = '' } = useParams()
  const res = useAchievement(slug)
  const a = res.data
  useMetaDescription(a ? a.description ?? a.overview ?? [a.award, a.event, a.organizer].filter(Boolean).join(' · ') ?? a.title : undefined)
  useEffect(() => {
    const prev = document.title
    document.title = a ? `${a.title} | Sripalavesh M` : 'Achievement not found | Sripalavesh M'
    return () => { document.title = prev }
  }, [a])

  if (res.loading && !a) return <PageState loading />
  if (res.error && res.error.status !== 404) return <PageState loading={false} error={res.error} onRetry={res.reload} />
  if (!a)
    return (
      <section className="grid min-h-screen place-items-center bg-forest px-5 pt-24 text-center">
        <div><h1 className="font-display text-5xl font-bold uppercase">Achievement not found</h1>
          <p className="mt-4 text-soft">This achievement does not exist.</p><div className="mt-8 flex justify-center"><Back /></div></div>
      </section>
    )

  const Icon = achievementIcons[a.category]
  const cover = a.images?.[0]
  const gallery = a.images?.slice(1) ?? []
  const facts = [
    a.award ? { label: 'Award / Recognition', value: a.award } : null,
    a.event ? { label: 'Competition / Event', value: a.event } : null,
    a.organizer ? { label: 'Organizing institution', value: a.organizer } : null,
    { label: 'Category', value: a.category },
    a.date ? { label: 'Date', value: formatDate(a.date) } : null,
  ].filter(Boolean) as { label: string; value: string }[]
  const team = a.team && (a.team.name || a.team.members?.length || a.team.note) ? a.team : undefined

  const blocks: { id: string; heading: string; body: ReactNode }[] = []
  if (a.overview) blocks.push({ id: 'overview', heading: 'Overview', body: <Paragraph text={a.overview} /> })
  if (a.challenge) blocks.push({ id: 'challenge', heading: 'Problem / Challenge', body: <Paragraph text={a.challenge} /> })
  if (a.contribution) blocks.push({ id: 'contribution', heading: 'My Contribution', body: <Paragraph text={a.contribution} /> })
  if (team) blocks.push({ id: 'team', heading: 'Team Information', body: (
    <div className="space-y-4">
      {team.name && <p className="font-display text-2xl font-semibold uppercase tracking-wide">{team.name}</p>}
      {team.members?.length ? <Bullets items={team.members} /> : null}
      {team.note && <Paragraph text={team.note} />}
    </div>) })
  if (a.outcome) blocks.push({ id: 'outcome', heading: 'Outcome / Recognition', body: <Paragraph text={a.outcome} /> })
  if (gallery.length) blocks.push({ id: 'gallery', heading: 'Photos & Gallery', body: (
    <ul className="grid gap-4 sm:grid-cols-2">{gallery.map((g) => <li key={g.src}><ZoomableImage src={g.src} alt={g.alt} caption={g.caption} className="aspect-[4/3] object-cover" /></li>)}</ul>) })
  if (a.documents?.length) blocks.push({ id: 'documents', heading: 'Supporting Documents', body: (
    <ul className="space-y-3">{a.documents.map((d) => (
      <li key={d.url}><a href={d.url} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-3 border border-white/15 px-4 py-3 text-sm transition hover:border-crimson">
        <FileText size={16} className="text-crimson-text" aria-hidden="true" />{d.title}<ExternalLink size={14} className="text-muted transition group-hover:text-white" aria-hidden="true" /></a></li>))}</ul>) })

  return (
    <article aria-labelledby="ach-title" className="relative min-h-screen overflow-hidden bg-forest pb-24 pt-28 sm:pt-32">
      <DetailBackground />
      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        <Back />
        <header className={`mt-10 grid items-center gap-10 ${cover ? 'lg:grid-cols-2 lg:gap-14' : ''}`}>
          <Reveal>
            <p className="flex items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-crimson-text"><Icon size={16} aria-hidden="true" />{a.category}</p>
            <h1 id="ach-title" className="mt-5 font-display text-4xl font-bold uppercase leading-[1] sm:text-5xl xl:text-6xl">{a.title}</h1>
            {a.award && <p className="mt-4 text-base font-medium text-white sm:text-lg">{a.award}</p>}
            {(a.event || a.organizer) && <p className="mt-2 text-sm text-soft sm:text-base">{[a.event, a.organizer].filter(Boolean).join(' · ')}</p>}
          </Reveal>
          {cover && <Reveal delay={0.15}><ZoomableImage src={cover.src} alt={cover.alt} caption={cover.caption} className="aspect-[4/3] object-cover" /></Reveal>}
        </header>
        <Reveal className="mt-12" amount={0.1}>
          <dl className="grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {facts.map((f) => <div key={f.label} className="bg-charcoal p-5"><dt className="text-[10px] uppercase tracking-[0.25em] text-muted">{f.label}</dt><dd className="mt-1 text-sm font-medium sm:text-base">{f.value}</dd></div>)}
          </dl>
        </Reveal>
        <div className="mt-16 max-w-3xl space-y-16">
          {blocks.map((b, i) => <DetailBlock key={b.id} n={i + 1} id={b.id} heading={b.heading}>{b.body}</DetailBlock>)}
        </div>
        <Reveal className="mt-20" amount={0.2}><div className="border-t border-white/10 pt-8"><Back /></div></Reveal>
      </div>
    </article>
  )
}
