/** Experiences types and category lists. Records are loaded from the database through /api/public. */
export type ExperienceCategoryId = 'professional' | 'academic'
export type ProfessionalType = 'Industrial Training' | 'Internship' | 'Industrial Visit'
export type AcademicType = 'Workshop' | 'Technical Event' | 'Organizing Role' | 'Volunteering'
export type ExperienceType = ProfessionalType | AcademicType
export type ExperienceStatus = 'preliminary' | 'confirmed'

export interface ExperienceImage { src: string; alt: string; caption?: string }
export interface ExperienceDocument { title: string; url: string }

export interface Experience {
  id: string
  /** URL segment: /experience/<slug> */
  slug: string
  title: string
  /** Company, institution, or organiser. */
  organization: string
  category: ExperienceCategoryId
  type: ExperienceType
  /** Role or participation type, when known. */
  role?: string
  /** ISO 'YYYY-MM' or 'YYYY-MM-DD'. Leave undefined when not provided. */
  startDate?: string
  endDate?: string
  ongoing?: boolean
  overview?: string
  activities?: string[]
  technicalExposure?: string[]
  /** Processes, equipment, or technologies learned. */
  learned?: string[]
  skillsDeveloped?: string[]
  keyLearnings?: string[]
  /** The first image is used as the card cover. */
  images?: ExperienceImage[]
  documents?: ExperienceDocument[]
  status: ExperienceStatus
  /** Optional notice at the top of the detail page. */
  notice?: string
  displayOrder: number
  /** Unpublished entries are hidden everywhere on the public site. */
  published: boolean
}

export interface ExperienceCategory {
  id: ExperienceCategoryId
  number: string
  title: string
  types: ExperienceType[]
  description: string
}

export const experienceCategories: ExperienceCategory[] = [
  { id: 'professional', number: '01', title: 'Professional & Industrial Experience', types: ['Industrial Training', 'Internship', 'Industrial Visit'],
    description: 'Hands-on exposure to industry through training, internships, and plant visits.' },
  { id: 'academic', number: '02', title: 'Academic & Leadership Experience', types: ['Workshop', 'Technical Event', 'Organizing Role', 'Volunteering'],
    description: 'Learning, teamwork, and leadership through workshops, events, and organising activities.' },
]

export function getCategory(id: ExperienceCategoryId): ExperienceCategory {
  return experienceCategories.find((c) => c.id === id)!
}
