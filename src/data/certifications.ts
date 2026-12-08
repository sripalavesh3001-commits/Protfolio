/** Certifications types and category lists. Records are loaded from the database through /api/public. */
export type CertificationCategory =
  | 'Online Courses' | 'NPTEL Certifications' | 'Industrial Training Certificates' | 'Workshop Certificates'
  | 'Technical Event Certificates' | 'Seminar Certificates' | 'Hackathon' | 'Other Certifications'

export const certificationCategories: CertificationCategory[] = [
  'Online Courses', 'NPTEL Certifications', 'Industrial Training Certificates', 'Workshop Certificates',
  'Technical Event Certificates', 'Seminar Certificates', 'Hackathon', 'Other Certifications',
]

export interface CertificateFile { url: string; kind: 'pdf' | 'image' }

export interface Certification {
  id: string
  /** URL segment: /certifications/<slug> */
  slug: string
  title: string
  issuer: string
  category: CertificationCategory
  /** ISO 'YYYY-MM' or 'YYYY-MM-DD'. */
  issueDate?: string
  /** Course / programme duration, e.g. '12 weeks'. */
  duration?: string
  /** Short text for cards. */
  description?: string
  overview?: string
  topics?: string[]
  skills?: string[]
  /** Thumbnail shown on cards (and as the preview when no original image file exists). */
  image?: { src: string; alt: string }
  /** Additional certificate images (e.g. back side, annexures). */
  images?: { src: string; alt: string; caption?: string }[]
  /** The original certificate (PDF or image). */
  file?: CertificateFile
  displayOrder: number
  published: boolean
}
