/** Skill types and helpers. Skills are loaded from the database through /api/public/skills. */
export type SkillLevel = 'Basic Knowledge' | 'Intermediate Knowledge' | 'Advanced Knowledge'
export type SkillIconName = 'simulation' | 'software' | 'code' | 'data' | 'analysis' | 'hardware' | 'lab'

export interface Skill {
  id: string
  name: string
  category: string
  level: SkillLevel
  /** Short line shown on the Home preview card. */
  summary: string
  /** Detailed text shown in the Skills section. */
  description: string
  icon: SkillIconName
  /** Optional uploaded image/logo; the icon is used when absent. */
  image?: { src: string; alt: string }
  /** Lower numbers appear first (also decides category order). */
  displayOrder: number
}

export interface SkillCategoryGroup { category: string; skills: Skill[] }

/** How many skills the Home preview shows. */
export const PREVIEW_LIMIT = 3

export function groupSkillsByCategory(list: Skill[]): SkillCategoryGroup[] {
  const groups: SkillCategoryGroup[] = []
  for (const skill of list) {
    const group = groups.find((g) => g.category === skill.category)
    if (group) group.skills.push(skill)
    else groups.push({ category: skill.category, skills: [skill] })
  }
  return groups
}
