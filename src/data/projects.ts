/** Project types. Projects are loaded from the database through /api/public/projects. */
export type ProjectStatus = 'sample' | 'preliminary' | 'completed'
export type ThumbnailVisual = 'urea' | 'thermochromic' | 'simulation'

export type ProjectBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'steps'; items: { title: string; text: string }[] }
  | { type: 'cards'; items: { title: string; text: string }[] }
  | { type: 'equations'; items: { label: string; formula: string; note?: string }[] }
  | { type: 'table'; headers: string[]; rows: string[][]; caption?: string }
  | { type: 'image'; src: string; alt: string; caption?: string }
  | { type: 'note'; text: string }

export interface ProjectSection { id: string; heading: string; blocks: ProjectBlock[] }

export interface Project {
  id: string
  /** URL segment: /projects/<slug> */
  slug: string
  title: string
  category: string
  status: ProjectStatus
  /** Thumbnail: provide `image` (e.g. '/projects/x.jpg' in /public) or fall back to a generated `visual`. */
  thumbnail: { image?: string; alt: string; visual: ThumbnailVisual }
  /** Gallery: prototype photos, screenshots, diagrams, working models. */
  images?: { src: string; alt: string; caption?: string }[]
  /** Lead paragraph on the detail page (never shown on Home). */
  overview: string
  facts: { label: string; value: string }[]
  /** Optional notice shown at the top of the detail page. */
  notice?: string
  sections: ProjectSection[]
  displayOrder: number
}

export const statusLabels: Record<ProjectStatus, string> = { sample: 'Sample entry', preliminary: 'Preliminary', completed: 'Completed' }
