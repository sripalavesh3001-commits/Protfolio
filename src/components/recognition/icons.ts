import { Award, BookOpen, Cpu, FlaskConical, GraduationCap, Factory, Lightbulb, Medal, Mic, MonitorPlay, Trophy, Users, Wrench, Zap, type LucideIcon } from 'lucide-react'
import type { CertificationCategory } from '../../data/certifications'
import type { AchievementCategory } from '../../data/achievements'

export const certificationIcons: Record<CertificationCategory, LucideIcon> = {
  'Online Courses': MonitorPlay, 'NPTEL Certifications': GraduationCap, 'Industrial Training Certificates': Factory,
  'Workshop Certificates': Wrench, 'Technical Event Certificates': Lightbulb, 'Seminar Certificates': Mic, 'Other Certifications': Award,'Hackathon': Trophy,
}
export const achievementIcons: Record<AchievementCategory, LucideIcon> = {
  'Competition Prizes': Trophy, 'Academic Achievements': BookOpen, 'Technical Achievements': Cpu, 'Project Competitions': FlaskConical,
  'Hackathons / Ideathons': Zap, 'Leadership Recognition': Users, 'Other Awards': Medal,
}
