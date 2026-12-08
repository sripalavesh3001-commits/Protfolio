/** Achievements types and category lists. Records are loaded from the database through /api/public. */
export type AchievementCategory =
  | 'Competition Prizes' | 'Academic Achievements' | 'Technical Achievements' | 'Project Competitions'
  | 'Hackathons / Ideathons' | 'Leadership Recognition' | 'Other Awards'

export const achievementCategories: AchievementCategory[] = [
  'Competition Prizes', 'Academic Achievements', 'Technical Achievements', 'Project Competitions',
  'Hackathons / Ideathons', 'Leadership Recognition', 'Other Awards',
]

export interface AchievementImage { src: string; alt: string; caption?: string }
export interface AchievementDocument { title: string; url: string }
export interface AchievementTeam { name?: string; members?: string[]; note?: string }

export interface Achievement {
  id: string
  /** URL segment: /achievements/<slug> */
  slug: string
  title: string
  category: AchievementCategory
  /** Award or recognition received. */
  award?: string
  /** Competition / event name. */
  event?: string
  organizer?: string
  /** ISO 'YYYY-MM' or 'YYYY-MM-DD'. */
  date?: string
  /** Short text for cards. */
  description?: string
  overview?: string
  challenge?: string
  contribution?: string
  team?: AchievementTeam
  outcome?: string
  /** The first image is the card/hero cover; the rest form the gallery. */
  images?: AchievementImage[]
  documents?: AchievementDocument[]
  displayOrder: number
  published: boolean
}
