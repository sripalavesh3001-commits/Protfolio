import { FileCheck2 } from 'lucide-react'
import { certCopy } from '../config/site'
import { useCertifications } from '../api/content'
import { SectionState } from './AsyncState'
import RecognitionPreview from './RecognitionPreview'
import CertificateCard from './recognition/CertificateCard'

export default function CertificationsPreview() {
  const res = useCertifications()
  if (!res.data) return <SectionState id="certifications-preview" loading={res.loading} error={res.error} onRetry={res.reload} />
  const list = res.data.slice(0, 3)
  return (
    <RecognitionPreview id="certifications-preview" label={certCopy.label} heading={`${certCopy.heading} ${certCopy.accent}`} sub={certCopy.previewSub}
      cta={certCopy.previewCta} to="/certifications" emptyIcon={FileCheck2} emptyText="Certificates will be displayed here once they are added." count={list.length}>
      {list.map((c, i) => <li key={c.id} className="w-full max-w-md sm:w-[22rem]"><CertificateCard cert={c} variant="compact" delay={0.1 * i} /></li>)}
    </RecognitionPreview>
  )
}
