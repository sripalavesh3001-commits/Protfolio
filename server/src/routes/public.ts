import { Router } from 'express'
import { prisma } from '../db'
import { notifyNewMessage } from '../services/email'
import { asyncHandler, notFound, ok } from '../lib/http'
import { cleanText } from '../lib/sanitize'
import { contactLimiter, feedbackLimiter, publicLimiter, trackLimiter } from '../middleware/limits'
import { isBot, recordVisit, visitorKey } from '../services/analytics'
import { achievementPublic, certificationPublic, experiencePublic, projectPublic, resumePublic, skillPublic } from '../serializers'
import { contactMessageSchema, feedbackSchema, visitSchema } from '../validation/schemas'

export const publicRouter = Router()
publicRouter.use(publicLimiter)
publicRouter.use((_req, res, next) => { res.set('Cache-Control', 'no-cache'); next() })

const order = [{ displayOrder: 'asc' as const }, { createdAt: 'asc' as const }]
const where = { published: true }

publicRouter.get('/skills', asyncHandler(async (_q, res) => ok(res, (await prisma.skill.findMany({ where, orderBy: order })).map(skillPublic))))

publicRouter.get('/projects', asyncHandler(async (_q, res) => ok(res, (await prisma.project.findMany({ where, orderBy: order })).map(projectPublic))))
publicRouter.get('/projects/:slug', asyncHandler(async (req, res) => {
  const r = await prisma.project.findFirst({ where: { slug: String(req.params.slug), ...where } })
  if (!r) throw notFound('Project not found'); ok(res, projectPublic(r))
}))

publicRouter.get('/experiences', asyncHandler(async (_q, res) => ok(res, (await prisma.experience.findMany({ where, orderBy: order })).map(experiencePublic))))
publicRouter.get('/experiences/:slug', asyncHandler(async (req, res) => {
  const r = await prisma.experience.findFirst({ where: { slug: String(req.params.slug), ...where } })
  if (!r) throw notFound('Experience not found'); ok(res, experiencePublic(r))
}))

publicRouter.get('/certifications', asyncHandler(async (_q, res) => ok(res, (await prisma.certification.findMany({ where, orderBy: order })).map(certificationPublic))))
publicRouter.get('/certifications/:slug', asyncHandler(async (req, res) => {
  const r = await prisma.certification.findFirst({ where: { slug: String(req.params.slug), ...where } })
  if (!r) throw notFound('Certification not found'); ok(res, certificationPublic(r))
}))

publicRouter.get('/achievements', asyncHandler(async (_q, res) => ok(res, (await prisma.achievement.findMany({ where, orderBy: order })).map(achievementPublic))))
publicRouter.get('/achievements/:slug', asyncHandler(async (req, res) => {
  const r = await prisma.achievement.findFirst({ where: { slug: String(req.params.slug), ...where } })
  if (!r) throw notFound('Achievement not found'); ok(res, achievementPublic(r))
}))

/** Only the single current + published resume is ever returned; older versions are never exposed. */
publicRouter.get('/resume', asyncHandler(async (_q, res) => {
  const r = await prisma.resumeVersion.findFirst({ where: { isCurrent: true, published: true }, orderBy: { updatedAt: 'desc' } })
  ok(res, r ? resumePublic(r) : null)
}))

publicRouter.get('/contact-info', asyncHandler(async (_q, res) => {
  const [info, links] = await Promise.all([prisma.contactInfo.findUnique({ where: { id: 'main' } }), prisma.socialLink.findMany({ where: { published: true, url: { not: '' } }, orderBy: order })])
  ok(res, {
    contactInfo: { email: info?.email ?? '', phone: info?.phone ?? '', location: info?.location ?? '', availability: info?.availability ?? '' },
    socialLinks: links.map((l) => ({ id: l.id, platform: l.platform, label: l.label, url: l.url, displayOrder: l.displayOrder, published: true })),
  })
}))

publicRouter.post('/contact', contactLimiter, asyncHandler(async (req, res) => {
  const body = contactMessageSchema.parse(req.body)
  // Honeypot: real visitors never fill this hidden field. Bots get a neutral response and nothing is stored.
  if (body.website && body.website.trim() !== '') return void ok(res, { received: true })
  const data = {
    name: cleanText(body.name), email: body.email, subject: cleanText(body.subject), message: cleanText(body.message, { multiline: true }),
  }
  if (data.name.length < 1 || data.subject.length < 1 || data.message.length < 10) return void res.status(400).json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Please check your message and try again.' } })
  const saved = await prisma.contactMessage.create({ data })
  ok(res, { received: true }, 201)
  // After the response: the message is already stored, so an email failure can never lose it.
  void notifyNewMessage(saved)
}))

// ---- Phase 11: anonymous visit tracking + exit feedback (no IP address or user-agent is ever stored) ----
publicRouter.post('/analytics/visit', trackLimiter, asyncHandler(async (req, res) => {
  const { visitorId } = visitSchema.parse(req.body)
  // Crawlers / monitors are not visitors. The user-agent is only inspected here and never stored.
  if (isBot(req.get('user-agent'))) return void ok(res, { counted: false })
  const r = await recordVisit(visitorId)
  ok(res, { counted: r.counted })
}))

const FEEDBACK_DEDUPE_MS = 24 * 60 * 60 * 1000
publicRouter.post('/feedback', feedbackLimiter, asyncHandler(async (req, res) => {
  const body = feedbackSchema.parse(req.body)
  if (body.website && body.website.trim() !== '') return void ok(res, { saved: true }) // honeypot: bots get a neutral answer, nothing is stored
  let message: string | null = null
  if (body.response === 'NO') {
    message = cleanText(body.message ?? '', { multiline: true })
    if (message.length < 3) return void res.status(400).json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Please write a few words about what I can improve.', details: [{ path: 'message', message: 'Please write at least 3 characters.' }] } })
    if (message.length > 1000) return void res.status(400).json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Please keep your feedback under 1000 characters.', details: [{ path: 'message', message: 'Keep this under 1000 characters.' }] } })
  }
  const visitor = body.visitorId ? await prisma.visitor.findUnique({ where: { visitorKey: visitorKey(body.visitorId) }, select: { id: true } }) : null
  if (visitor) {
    const recent = await prisma.exitFeedback.findFirst({ where: { visitorId: visitor.id, createdAt: { gt: new Date(Date.now() - FEEDBACK_DEDUPE_MS) } }, select: { id: true } })
    if (recent) return void ok(res, { saved: false, duplicate: true }) // one answer per visitor per day; the visitor may still leave
  }
  await prisma.exitFeedback.create({ data: { visitorId: visitor?.id ?? null, response: body.response, message } })
  ok(res, { saved: true }, 201)
}))
