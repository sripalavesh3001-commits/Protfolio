import { Briefcase, Building2, ClipboardList, Factory, HeartHandshake, Lightbulb, Wrench, type LucideIcon } from 'lucide-react'
import type { ExperienceType } from '../../data/experiences'

export const experienceIcons: Record<ExperienceType, LucideIcon> = {
  'Industrial Training': Factory, Internship: Briefcase, 'Industrial Visit': Building2,
  Workshop: Wrench, 'Technical Event': Lightbulb, 'Organizing Role': ClipboardList, Volunteering: HeartHandshake,
}
