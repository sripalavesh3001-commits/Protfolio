import { AppWindow, BarChart3, Code, Cpu, Database, FlaskConical, Workflow, type LucideIcon } from 'lucide-react'
import type { SkillIconName } from '../../data/skills'

export const skillIcons: Record<SkillIconName, LucideIcon> = {
  simulation: Workflow, software: AppWindow, code: Code, data: Database, analysis: BarChart3, hardware: Cpu, lab: FlaskConical,
}
