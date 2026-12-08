import { useEffect, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Download, ExternalLink } from 'lucide-react'
import { certCopy } from '../config/site'
import { useCertification } from '../api/content'
import { useMetaDescription } from '../lib/useMeta'
import { PageState } from '../components/AsyncState'
import { formatDate } from '../lib/experienceFormat'
import Reveal from '../components/Reveal'
import { Bullets, Chips, DetailBackground, DetailBlock, Paragraph } from '../components/detail/DetailBlock'
import ImageGallery from '../components/media/ImageGallery'
import ZoomableImage from '../components/recognition/ImageLightbox'
import { certificationIcons } from '../components/recognition/icons'

const Back = () => (
  <Link to="/certifications" className="group inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-soft transition hover:text-white">
    <ArrowLeft size={16} className="text-crimson-text transition-transform group-hover:-translate-x-1.5" />{certCopy.back}
  </Link>
)
const btn = 'inline-flex items-center justify-center gap-3 px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] transition'

export default function CertificationDetailPage() {
  const { slug = '' } = useParams()
  const res = useCertification(slug)
  const cert = res.data
  useMetaDescription(cert ? cert.description ?? cert.overview ?? `${cert.title}, issued by ${cert.issuer} — certificate of Sripalavesh M.` : undefined)
  useEffect(() => {
    const prev = document.title
    document.title = cert ? `${cert.title} | Sripalavesh M` : 'Certificate not found | Sripalavesh M'
    return () => { document.title = prev }
  }, [cert])

  if (res.loading && !cert) return <PageState loading />
  if (res.error && res.error.status !== 404) return <PageState loading={false} error={res.error} onRetry={res.reload} />
  if (!cert)
    return (
      <section className="grid min-h-screen place-items-center bg-forest px-5 pt-24 text-center">
        <div><h1 className="font-display text-5xl font-bold uppercase">Certificate not found</h1>
          <p className="mt-4 text-soft">This certificate does not exist.</p><div className="mt-8 flex justify-center"><Back /></div></div>
      </section>
    )

  const Icon = certificationIcons[cert.category]
  const facts = [
    { label: 'Issuing organization', value: cert.issuer },
    { label: 'Category', value: cert.category },
    cert.issueDate ? { label: 'Issue date', value: formatDate(cert.issueDate) } : null,
    cert.duration ? { label: 'Course / programme duration', value: cert.duration } : null,
  ].filter(Boolean) as { label: string; value: string }[]
  const file = cert.file
  const previewImage = file?.kind === 'image' ? file.url : cert.image?.src
  const previewAlt = cert.image?.alt ?? `Certificate: ${cert.title}`
  const blocks: { id: string; heading: string; body: ReactNode }[] = []
  if (cert.overview) blocks.push({ id: 'overview', heading: 'Overview', body: <Paragraph text={cert.overview} /> })
  if (cert.skills?.length) blocks.push({ id: 'skills', heading: 'Skills & Knowledge Gained', body: <Chips items={cert.skills} /> })
  if (cert.topics?.length) blocks.push({ id: 'topics', heading: 'Topics Covered', body: <Bullets items={cert.topics} /> })
  if (previewImage || file?.kind === 'pdf')
    blocks.push({ id: 'preview', heading: 'Certificate Preview', body: (
      <div className="space-y-5">
        {file?.kind === 'pdf' ? (
          <object data={file.url} type="application/pdf" aria-label={`PDF: ${cert.title}`} className="h-[32rem] w-full border border-white/10 bg-charcoal sm:h-[40rem]">
            <p className="p-6 text-sm text-soft">Your browser can’t display this PDF inline. Use the buttons below to open or download it.</p>
          </object>
        ) : previewImage ? <ZoomableImage src={previewImage} alt={previewAlt} className="h-auto" /> : null}
        {file && (
          <div className="flex flex-col gap-3 sm:flex-row">
            <a href={file.url} target="_blank" rel="noopener noreferrer" className={`${btn} bg-crimson hover:bg-[#c02524]`}><ExternalLink size={16} aria-hidden="true" />View Original Certificate</a>
            <a href={file.url} download className={`${btn} border border-white/30 hover:border-white hover:bg-white hover:text-charcoal`}><Download size={16} aria-hidden="true" />Download</a>
          </div>
        )}
      </div>) })
  if (cert.images?.length) blocks.push({ id: 'more-images', heading: 'More Certificate Images', body: <ImageGallery items={cert.images} cols="sm:grid-cols-2" /> })

  return (
    <article aria-labelledby="cert-title" className="relative min-h-screen overflow-hidden bg-forest pb-24 pt-28 sm:pt-32">
      <DetailBackground />
      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        <Back />
        <Reveal className="mt-10">
          <p className="flex items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-crimson-text"><Icon size={16} aria-hidden="true" />{cert.category}</p>
          <h1 id="cert-title" className="mt-5 font-display text-4xl font-bold uppercase leading-[1] sm:text-5xl xl:text-6xl">{cert.title}</h1>
          <p className="mt-4 text-base text-soft sm:text-lg">{cert.issuer}</p>
        </Reveal>
        <Reveal className="mt-12" amount={0.1}>
          <dl className="grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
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
