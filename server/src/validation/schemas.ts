import { z } from 'zod'

const req = (max = 200) => z.string().trim().min(1, 'This field is required').max(max, `Keep this under ${max} characters`)
const opt = (max = 200) => z.string().trim().max(max, `Keep this under ${max} characters`).nullish().transform((v) => (v ? v : null))
const slugRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const slugOpt = z.union([z.string().trim().toLowerCase().regex(slugRe, 'Use lowercase letters, numbers and hyphens').max(80), z.literal('')]).optional()
const dateStr = z.union([z.string().trim().regex(/^\d{4}-\d{2}(-\d{2})?$/, 'Use YYYY-MM or YYYY-MM-DD'), z.literal('')]).nullish().transform((v) => v || null)
const httpUrl = z.string().trim().max(1000).refine((u) => { try { return /^https?:$/.test(new URL(u).protocol) } catch { return false } }, 'Must be a valid http(s) URL')
const localRecoveredUrl = z.string().trim().max(1000).regex(/^\/recovered-media\/[A-Za-z0-9._/-]+$/, 'Use a recovered media path').refine((u) => !u.split('/').some((part) => part === '.' || part === '..'), 'Invalid recovered media path')
const resourceUrl = z.union([httpUrl, localRecoveredUrl])
const optUrl = z.union([resourceUrl, z.literal('')]).nullish().transform((v) => v || null)
const lines = z.array(req(600)).max(60).default([])
const order = z.coerce.number().int().min(0).max(100000).default(0)
const published = z.boolean().default(true)
const image = z.object({ src: resourceUrl, alt: z.string().trim().max(200).default(''), caption: opt(300) })
const doc = z.object({ title: req(150), url: resourceUrl })

export const skillSchema = z.object({
  slug: slugOpt, name: req(100), category: req(100),
  level: z.enum(['Basic Knowledge', 'Intermediate Knowledge', 'Advanced Knowledge']),
  summary: z.string().trim().max(400).default(''), description: z.string().trim().max(2000).default(''),
  icon: z.enum(['simulation', 'software', 'code', 'data', 'analysis', 'hardware', 'lab']).default('software'),
  imageUrl: optUrl, imageAlt: opt(200),
  displayOrder: order, published,
})

const blockText = z.string().trim().min(1).max(5000)
const titled = z.object({ title: req(150), text: z.string().trim().min(1).max(1500) })
const block = z.discriminatedUnion('type', [
  z.object({ type: z.literal('paragraph'), text: blockText }),
  z.object({ type: z.literal('note'), text: blockText }),
  z.object({ type: z.literal('list'), items: z.array(req(1000)).min(1).max(60) }),
  z.object({ type: z.literal('steps'), items: z.array(titled).min(1).max(40) }),
  z.object({ type: z.literal('cards'), items: z.array(titled).min(1).max(40) }),
  z.object({ type: z.literal('equations'), items: z.array(z.object({ label: req(150), formula: req(300), note: opt(500) })).min(1).max(30) }),
  z.object({ type: z.literal('table'), headers: z.array(req(100)).min(1).max(10), rows: z.array(z.array(z.string().trim().max(300)).max(10)).max(60), caption: opt(300) }),
  z.object({ type: z.literal('image'), src: httpUrl, alt: z.string().trim().max(200).default(''), caption: opt(300) }),
])
const section = z.object({ id: z.string().trim().regex(slugRe, 'Section id: lowercase letters, numbers, hyphens').max(60), heading: req(150), blocks: z.array(block).max(60) })

export const projectSchema = z.object({
  slug: slugOpt, title: req(200), category: req(150),
  status: z.enum(['sample', 'preliminary', 'completed']).default('sample'),
  thumbnailUrl: optUrl, thumbnailAlt: z.string().trim().max(200).default(''), images: z.array(image).max(30).default([]),
  visual: z.enum(['urea', 'thermochromic', 'simulation']).default('simulation'),
  overview: req(3000), facts: z.array(z.object({ label: req(80), value: req(200) })).max(8).default([]),
  notice: opt(600), sections: z.array(section).max(30).default([]), displayOrder: order, published,
})

const PRO = ['Industrial Training', 'Internship', 'Industrial Visit'] as const
const ACA = ['Workshop', 'Technical Event', 'Organizing Role', 'Volunteering'] as const
export const experienceSchema = z.object({
  slug: slugOpt, title: req(200), organization: req(200),
  category: z.enum(['professional', 'academic']), type: z.enum([...PRO, ...ACA]),
  role: opt(150), startDate: dateStr, endDate: dateStr, ongoing: z.boolean().default(false), overview: opt(3000),
  activities: lines, technicalExposure: lines, learned: lines, skillsDeveloped: lines, keyLearnings: lines,
  images: z.array(image).max(30).default([]), documents: z.array(doc).max(20).default([]),
  status: z.enum(['preliminary', 'confirmed']).default('confirmed'), notice: opt(600), displayOrder: order, published,
}).refine((v) => (v.category === 'professional' ? (PRO as readonly string[]).includes(v.type) : (ACA as readonly string[]).includes(v.type)), { path: ['type'], message: 'This type does not belong to the selected category' })
  .refine((v) => !v.startDate || !v.endDate || v.endDate >= v.startDate, { path: ['endDate'], message: 'End date must not be before the start date' })

export const certificationSchema = z.object({
  slug: slugOpt, title: req(200), issuer: req(200),
  category: z.enum(['Online Courses', 'NPTEL Certifications', 'Industrial Training Certificates', 'Workshop Certificates', 'Technical Event Certificates', 'Seminar Certificates', 'Hackathon', 'Other Certifications']),
  issueDate: dateStr, duration: opt(100), description: opt(600), overview: opt(3000), topics: lines, skills: lines,
  imageUrl: optUrl, imageAlt: opt(200), images: z.array(image).max(20).default([]), fileUrl: optUrl, fileKind: z.enum(['pdf', 'image']).nullish().transform((v) => v ?? null),
  displayOrder: order, published,
}).transform((v) => ({ ...v, fileKind: v.fileUrl ? v.fileKind ?? (/\.pdf($|\?)/i.test(v.fileUrl) ? 'pdf' : 'image') : null }))

export const achievementSchema = z.object({
  slug: slugOpt, title: req(200),
  category: z.enum(['Competition Prizes', 'Academic Achievements', 'Technical Achievements', 'Project Competitions', 'Hackathons / Ideathons', 'Leadership Recognition', 'Other Awards']),
  award: opt(200), event: opt(200), organizer: opt(200), date: dateStr, description: opt(600), overview: opt(3000),
  challenge: opt(3000), contribution: opt(3000),
  team: z.object({ name: opt(150), members: z.array(req(150)).max(30).default([]), note: opt(1000) }).nullish().transform((t) => (t && (t.name || t.members.length || t.note) ? t : null)),
  outcome: opt(3000), images: z.array(image).max(40).default([]), documents: z.array(doc).max(20).default([]), displayOrder: order, published,
})

export const resumeSchema = z.object({
  title: req(150), description: opt(600), fileUrl: httpUrl, lastUpdated: dateStr,
  isCurrent: z.boolean().default(false), published: z.boolean().default(false),
})

export const contactInfoSchema = z.object({
  email: z.union([z.string().trim().toLowerCase().email('Enter a valid email address').max(254), z.literal('')]).default(''),
  phone: z.union([z.string().trim().regex(/^\+?[\d\s()-]{6,25}$/, 'Enter a valid phone number'), z.literal('')]).default(''),
  location: z.string().trim().max(200).default(''), availability: z.string().trim().max(200).default(''),
})
export const socialSchema = z.object({
  platform: z.enum(['linkedin', 'github', 'portfolio', 'other']), label: req(60),
  url: z.union([httpUrl, z.literal('')]).default(''), displayOrder: order, published,
})

export const contactMessageSchema = z.object({
  name: req(100), email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(254),
  subject: req(150), message: z.string().trim().min(10, 'Please write at least 10 characters.').max(2000),
  website: z.string().max(200).optional(),
})
export const loginSchema = z.object({ email: z.string().trim().toLowerCase().email().max(254), password: z.string().min(1).max(200) })
export const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(12, 'Use at least 12 characters').max(200).refine((p) => /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p), 'Include upper-case, lower-case and a number'),
})

// ---- Phase 11: visitor analytics + exit feedback ----
/** Anonymous visitor id generated in the browser (UUID v4 format). */
const visitorId = z.string().trim().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, 'Invalid visitor id')
export const visitSchema = z.object({ visitorId })
export const feedbackSchema = z.object({
  visitorId: visitorId.optional(),
  response: z.enum(['YES', 'NO']),
  message: z.string().max(4000).optional(),
  website: z.string().max(200).optional(), // honeypot
})
export const feedbackQuerySchema = z.object({
  response: z.enum(['YES', 'NO']).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})
export const analyticsQuerySchema = z.object({ days: z.coerce.number().int().min(7).max(365).default(30), months: z.coerce.number().int().min(3).max(36).default(12) })
