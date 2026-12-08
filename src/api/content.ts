import type { Skill } from '../data/skills'
import type { Project } from '../data/projects'
import type { Experience } from '../data/experiences'
import type { Certification } from '../data/certifications'
import type { Achievement } from '../data/achievements'
import type { ResumeVersion } from '../data/resumes'
import type { ContactPayload } from '../data/contact'
import { request } from './client'
import { useResource } from './useResource'

const get = <T,>(path: string) => request<T>('GET', `/api/public${path}`)
const enc = encodeURIComponent

export const useSkills = () => useResource<Skill[]>('skills', () => get('/skills'))
export const useProjects = () => useResource<Project[]>('projects', () => get('/projects'))
export const useProject = (slug: string) => useResource<Project>(`project:${slug}`, () => get(`/projects/${enc(slug)}`))
export const useExperiences = () => useResource<Experience[]>('experiences', () => get('/experiences'))
export const useExperience = (slug: string) => useResource<Experience>(`experience:${slug}`, () => get(`/experiences/${enc(slug)}`))
export const useCertifications = () => useResource<Certification[]>('certifications', () => get('/certifications'))
export const useCertification = (slug: string) => useResource<Certification>(`certification:${slug}`, () => get(`/certifications/${enc(slug)}`))
export const useAchievements = () => useResource<Achievement[]>('achievements', () => get('/achievements'))
export const useAchievement = (slug: string) => useResource<Achievement>(`achievement:${slug}`, () => get(`/achievements/${enc(slug)}`))
export const useResume = () => useResource<ResumeVersion | null>('resume', () => get('/resume'))
export const useContactInfo = () => useResource<ContactPayload>('contact-info', () => get('/contact-info'))
