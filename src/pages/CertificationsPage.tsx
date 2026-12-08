import { FileCheck2 } from 'lucide-react'
import { certCopy } from '../config/site'
import { useCertifications } from '../api/content'
import { certificationCategories } from '../data/certifications'
import RecognitionListPage from '../components/recognition/RecognitionListPage'
import CertificateCard from '../components/recognition/CertificateCard'

export default function CertificationsPage() {
  const res = useCertifications()
  return (
    <RecognitionListPage title="Certifications" label={certCopy.label} heading={certCopy.heading} accent={certCopy.accent} sub={certCopy.sub}
      items={res.data ?? []} loading={res.loading && !res.data} error={res.data ? undefined : res.error} onRetry={res.reload} categories={certificationCategories} noun="certificate" emptyText={certCopy.empty} EmptyIcon={FileCheck2}
      renderCard={(c, i) => <CertificateCard cert={c} delay={0.06 * (i % 3)} />} />
  )
}
