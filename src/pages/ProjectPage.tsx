import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { projectsCopy } from '../config/site'
import { useProject, useProjects } from '../api/content'
import { useMetaDescription } from '../lib/useMeta'
import { PageState } from '../components/AsyncState'
import { statusLabels } from '../data/projects'
import { Molecule } from '../components/Background'
import Reveal from '../components/Reveal'
import ImageGallery from '../components/media/ImageGallery'
import ProjectBlockView from '../components/projects/ProjectBlocks'
import ProjectThumb from '../components/projects/ProjectThumb'

const backClass = 'group inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-soft transition hover:text-white'
const Back = () => (
  <Link to="/#projects" className={backClass}>
    <ArrowLeft size={16} className="text-crimson-text transition-transform group-hover:-translate-x-1.5" />{projectsCopy.back}
  </Link>
)

export default function ProjectPage() {
  const { slug = '' } = useParams()
  const res = useProject(slug)
  const project = res.data
  const listRes = useProjects()
  useMetaDescription(project?.overview)
  useEffect(() => {
    const prev = document.title
    document.title = project ? `${project.title} | Sripalavesh M` : 'Project not found | Sripalavesh M'
    return () => { document.title = prev }
  }, [project])

  if (res.loading && !project) return <PageState loading />
  if (res.error && res.error.status !== 404) return <PageState loading={false} error={res.error} onRetry={res.reload} />
  if (!project)
    return (
      <section className="grid min-h-screen place-items-center bg-forest px-5 pt-24 text-center">
        <div>
          <h1 className="font-display text-5xl font-bold uppercase">Project not found</h1>
          <p className="mt-4 text-soft">This project does not exist.</p>
          <div className="mt-8 flex justify-center"><Back /></div>
        </div>
      </section>
    )

  const all = listRes.data ?? []
  const i = all.findIndex((p) => p.id === project.id)
  const next = all[(i + 1) % all.length]

  return (
    <article aria-labelledby="project-title" className="relative overflow-hidden bg-forest pb-24 pt-28 sm:pt-32">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal via-transparent to-charcoal" />
        <div className="absolute -right-40 top-40 h-[32rem] w-[32rem] rounded-full bg-crimson/10 blur-[140px]" />
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '64px 64px' }} />
        <Molecule className="-left-16 top-24 hidden w-[26rem] opacity-30 md:block" delay={1} />
      </div>
      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        <Back />
        <header className="mt-10 grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <Reveal>
              <p className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-crimson-text">
                <span className="h-px w-8 bg-crimson" />{project.category}
              </p>
              <h1 id="project-title" className="mt-5 font-display text-4xl font-bold uppercase leading-[1] sm:text-5xl xl:text-6xl">{project.title}</h1>
              <span className="mt-5 inline-block border border-crimson/60 px-3 py-1 text-[10px] uppercase tracking-[0.25em]">{statusLabels[project.status]}</span>
            </Reveal>
            <Reveal delay={0.1}><p className="mt-6 text-sm leading-relaxed text-soft sm:text-base">{project.overview}</p></Reveal>
          </div>
          <Reveal delay={0.15}>
            <div className="relative">
              <span aria-hidden="true" className="absolute -left-2 -top-2 h-10 w-10 border-l border-t border-crimson" />
              <span aria-hidden="true" className="absolute -bottom-2 -right-2 h-10 w-10 border-b border-r border-crimson" />
              <ProjectThumb project={project} className="aspect-[4/3] border border-white/10" />
            </div>
          </Reveal>
        </header>

        <Reveal className="mt-12" amount={0.1}>
          <dl className="grid gap-px border border-white/10 bg-white/10 sm:grid-cols-3">
            {project.facts.map((f) => (
              <div key={f.label} className="bg-charcoal p-5">
                <dt className="text-[10px] uppercase tracking-[0.25em] text-muted">{f.label}</dt>
                <dd className="mt-1 text-sm font-medium sm:text-base">{f.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        {project.images && project.images.length > 0 && (
          <Reveal className="mt-12" amount={0.1}>
            <section aria-labelledby="project-gallery-h">
              <h2 id="project-gallery-h" className="mb-5 font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">Project Gallery</h2>
              <ImageGallery items={project.images} />
            </section>
          </Reveal>
        )}
        {project.notice && <Reveal className="mt-6" amount={0.1}><p className="border-l-2 border-crimson bg-crimson/10 px-4 py-3 text-sm text-white/90">{project.notice}</p></Reveal>}

        <div className="mt-16 lg:grid lg:grid-cols-[13rem_1fr] lg:gap-14">
          <nav aria-label="On this page" className="hidden lg:block">
            <ul className="sticky top-28 space-y-3 border-l border-white/10 pl-5">
              {project.sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="text-[11px] uppercase tracking-[0.2em] text-muted transition hover:text-white">{s.heading}</a></li>)}
            </ul>
          </nav>
          <div className="min-w-0 space-y-16">
            {project.sections.map((s, n) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-28">
                <Reveal amount={0.5} y={18}>
                  <p className="font-display text-sm font-bold tracking-[0.3em] text-crimson-text">{String(n + 1).padStart(2, '0')}</p>
                  <h2 id={`${s.id}-h`} className="mt-1 font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">{s.heading}</h2>
                </Reveal>
                <div className="mt-6 space-y-6">{s.blocks.map((b, k) => <ProjectBlockView key={k} block={b} />)}</div>
              </section>
            ))}
          </div>
        </div>

        <Reveal className="mt-20" amount={0.2}>
          <div className="flex flex-col items-stretch justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row sm:items-center">
            <Back />
            {all.length > 1 && (
              <Link to={`/projects/${next.slug}`} className="group inline-flex items-center justify-between gap-4 border border-white/20 px-5 py-4 transition hover:border-crimson sm:max-w-sm">
                <span className="min-w-0"><span className="block text-[10px] uppercase tracking-[0.25em] text-muted">Next project</span><span className="mt-1 block truncate text-sm font-medium">{next.title}</span></span>
                <ArrowRight size={18} className="shrink-0 text-crimson-text transition-transform group-hover:translate-x-1.5" />
              </Link>
            )}
          </div>
        </Reveal>
      </div>
    </article>
  )
}
