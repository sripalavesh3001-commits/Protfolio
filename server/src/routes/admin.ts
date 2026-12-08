import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '../db'
import { AppError, asyncHandler, badRequest, conflict, forbidden, notFound, ok } from '../lib/http'
import { adminLimiter } from '../middleware/limits'
import { requireAdmin } from '../middleware/auth'
import { cleanupRemovedFiles } from '../services/media'
import { emailConfigured, emailProvider, notificationRecipient, notifyNewMessage, sendMail } from '../services/email'
import { runMediaCleanup, runMediaCleanupExclusive } from '../services/mediaCleanup'
import { env } from '../env'
import { issueSession } from '../middleware/auth'
import { rateLimitMode } from '../middleware/limits'
import { logActivity } from '../services/activity'
import { getAnalytics, getFeedbackSummary } from '../services/analytics'
import { achievementSchema, analyticsQuerySchema, feedbackQuerySchema, certificationSchema, contactInfoSchema, experienceSchema, passwordSchema, projectSchema, resumeSchema, skillSchema, socialSchema } from '../validation/schemas'
import { crud } from './crud'
import { uploadsRouter } from './uploads'

export const adminRouter = Router()
adminRouter.use(adminLimiter, requireAdmin)
/** Serialises changes to the resume list so simultaneous requests queue instead of deadlocking. */
const lockResumes = (tx: { $executeRaw: (q: TemplateStringsArray, ...v: unknown[]) => Promise<number> }) => tx.$executeRaw`SELECT pg_advisory_xact_lock(727274202)`
const currentConflict = (e: unknown) => ((e as { code?: string }).code === 'P2002' ? conflict('Another resume was just set as current. Please try again.') : e)

adminRouter.get('/dashboard', asyncHandler(async (_q, res) => {
  const [skills, projects, experiences, certifications, achievements, currentResume, unread, totalMessages, activity] = await Promise.all([
    prisma.skill.groupBy({ by: ['published'], _count: true }), prisma.project.groupBy({ by: ['published'], _count: true }),
    prisma.experience.groupBy({ by: ['published'], _count: true }), prisma.certification.groupBy({ by: ['published'], _count: true }),
    prisma.achievement.groupBy({ by: ['published'], _count: true }),
    prisma.resumeVersion.findFirst({ where: { isCurrent: true }, select: { id: true, title: true, published: true, lastUpdated: true, updatedAt: true } }),
    prisma.contactMessage.count({ where: { read: false } }), prisma.contactMessage.count(),
    prisma.activityLog.findMany({ orderBy: { createdAt: 'desc' }, take: 10 }),
  ])
  const tally = (g: { published: boolean; _count: number }[]) => ({ total: g.reduce((a, x) => a + x._count, 0), published: g.find((x) => x.published)?._count ?? 0 })
  ok(res, {
    counts: { skills: tally(skills), projects: tally(projects), experiences: tally(experiences), certifications: tally(certifications), achievements: tally(achievements) },
    resume: currentResume ? { status: currentResume.published ? 'published' : 'unpublished', title: currentResume.title, lastUpdated: currentResume.lastUpdated } : { status: 'none' },
    messages: { unread, total: totalMessages }, activity,
  })
}))

// ---- Phase 11: visitor analytics + exit feedback (admin only: this whole router requires a valid admin session) ----
adminRouter.get('/analytics', asyncHandler(async (req, res) => {
  const q = analyticsQuerySchema.parse(req.query)
  ok(res, await getAnalytics(q.days, q.months))
}))

adminRouter.get('/feedback', asyncHandler(async (req, res) => {
  const q = feedbackQuerySchema.parse(req.query)
  const where = q.response ? { response: q.response } : {}
  const [summary, total, rows] = await Promise.all([
    getFeedbackSummary(),
    prisma.exitFeedback.count({ where }),
    prisma.exitFeedback.findMany({ where, orderBy: [{ createdAt: 'desc' }, { number: 'desc' }], skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
  ])
  ok(res, {
    summary,
    items: rows.map((r) => ({ id: r.id, number: r.number, visitor: `Visitor ${r.number}`, response: r.response, message: r.message, createdAt: r.createdAt })),
    page: q.page, pageSize: q.pageSize, total, pages: Math.max(1, Math.ceil(total / q.pageSize)),
  })
}))

adminRouter.delete('/feedback/:id', asyncHandler(async (req, res) => {
  const id = String(req.params.id)
  const row = await prisma.exitFeedback.findUnique({ where: { id } })
  if (!row) throw notFound('Feedback not found')
  await prisma.exitFeedback.delete({ where: { id } })
  await logActivity('delete', 'Feedback', `Deleted feedback #${row.number}`, id)
  ok(res, { deleted: true })
}))

crud(adminRouter, { path: '/skills', entity: 'Skill', model: prisma.skill, schema: skillSchema, titleField: 'name', hasSlug: true })
crud(adminRouter, { path: '/projects', entity: 'Project', model: prisma.project, schema: projectSchema, titleField: 'title', hasSlug: true })
crud(adminRouter, { path: '/experiences', entity: 'Experience', model: prisma.experience, schema: experienceSchema, titleField: 'title', hasSlug: true })
crud(adminRouter, { path: '/certifications', entity: 'Certification', model: prisma.certification, schema: certificationSchema, titleField: 'title', hasSlug: true })
crud(adminRouter, { path: '/achievements', entity: 'Achievement', model: prisma.achievement, schema: achievementSchema, titleField: 'title', hasSlug: true })
crud(adminRouter, { path: '/social-links', entity: 'Social link', model: prisma.socialLink, schema: socialSchema, titleField: 'label' })

// ---- Resume versions: at most one current version; only current + published is public ----
adminRouter.get('/resumes', asyncHandler(async (_q, res) => ok(res, await prisma.resumeVersion.findMany({ orderBy: { createdAt: 'desc' } }))))

adminRouter.post('/resumes', asyncHandler(async (req, res) => {
  const data = resumeSchema.parse(req.body)
  const rec = await prisma.$transaction(async (tx) => {
    await lockResumes(tx)
    if (data.isCurrent) await tx.resumeVersion.updateMany({ where: { isCurrent: true }, data: { isCurrent: false } })
    return tx.resumeVersion.create({ data })
  }).catch((e) => { throw currentConflict(e) })
  await logActivity('create', 'Resume', `Added resume “${rec.title}”`, rec.id)
  ok(res, rec, 201)
}))

adminRouter.put('/resumes/:id', asyncHandler(async (req, res) => {
  const id = String(req.params.id)
  const existing = await prisma.resumeVersion.findUnique({ where: { id } })
  if (!existing) throw notFound('Resume not found')
  const data = resumeSchema.parse(req.body)
  const rec = await prisma.$transaction(async (tx) => {
    await lockResumes(tx)
    if (data.isCurrent) await tx.resumeVersion.updateMany({ where: { isCurrent: true, id: { not: id } }, data: { isCurrent: false } })
    return tx.resumeVersion.update({ where: { id }, data })
  }).catch((e) => { throw currentConflict(e) })
  await cleanupRemovedFiles(existing, rec)
  await logActivity('update', 'Resume', `Updated resume “${rec.title}”`, id)
  ok(res, rec)
}))

adminRouter.patch('/resumes/:id/current', asyncHandler(async (req, res) => {
  const id = String(req.params.id)
  const rec = await prisma.$transaction(async (tx) => {
    await lockResumes(tx)
    const target = await tx.resumeVersion.findUnique({ where: { id } })
    if (!target) throw notFound('Resume not found')
    await tx.resumeVersion.updateMany({ where: { isCurrent: true, id: { not: id } }, data: { isCurrent: false } })
    return tx.resumeVersion.update({ where: { id }, data: { isCurrent: true } })
  }).catch((e) => { throw currentConflict(e) })
  await logActivity('update', 'Resume', `Set “${rec.title}” as the current resume`, id)
  ok(res, rec)
}))

adminRouter.patch('/resumes/:id/publish', asyncHandler(async (req, res) => {
  const published = (req.body as { published?: unknown })?.published
  if (typeof published !== 'boolean') throw badRequest('“published” must be true or false')
  const rec = await prisma.resumeVersion.update({ where: { id: String(req.params.id) }, data: { published } })
  await logActivity('publish', 'Resume', `${published ? 'Published' : 'Unpublished'} resume “${rec.title}”`, rec.id)
  ok(res, rec)
}))

adminRouter.delete('/resumes/:id', asyncHandler(async (req, res) => {
  const id = String(req.params.id)
  const existing = await prisma.resumeVersion.findUnique({ where: { id } })
  if (!existing) throw notFound('Resume not found')
  if (existing.isCurrent && existing.published) throw conflict('This is the live resume. Unpublish it or set another resume as current before deleting.')
  await prisma.resumeVersion.delete({ where: { id } })
  await cleanupRemovedFiles(existing)
  await logActivity('delete', 'Resume', `Deleted resume “${existing.title}”`, id)
  ok(res, { deleted: true })
}))

// ---- Contact details ----
adminRouter.get('/contact-info', asyncHandler(async (_q, res) => ok(res, await prisma.contactInfo.upsert({ where: { id: 'main' }, update: {}, create: { id: 'main' } }))))
adminRouter.put('/contact-info', asyncHandler(async (req, res) => {
  const data = contactInfoSchema.parse(req.body)
  const rec = await prisma.contactInfo.upsert({ where: { id: 'main' }, update: data, create: { id: 'main', ...data } })
  await logActivity('update', 'Contact', 'Updated contact details')
  ok(res, rec)
}))

// ---- Messages ----
adminRouter.get('/messages', asyncHandler(async (_q, res) => ok(res, await prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 500 }))))
adminRouter.get('/messages/:id', asyncHandler(async (req, res) => {
  const m = await prisma.contactMessage.findUnique({ where: { id: String(req.params.id) } })
  if (!m) throw notFound('Message not found'); ok(res, m)
}))
adminRouter.patch('/messages/:id/read', asyncHandler(async (req, res) => {
  const read = (req.body as { read?: unknown })?.read
  if (typeof read !== 'boolean') throw badRequest('“read” must be true or false')
  ok(res, await prisma.contactMessage.update({ where: { id: String(req.params.id) }, data: { read } }))
}))
adminRouter.post('/messages/:id/notify', asyncHandler(async (req, res) => {
  const m = await prisma.contactMessage.findUnique({ where: { id: String(req.params.id) } })
  if (!m) throw notFound('Message not found')
  if (!emailConfigured) throw conflict('Email notifications are not configured on the server.')
  const status = await notifyNewMessage(m)
  if (status === 'none') throw conflict('No notification address is set. Add one in Settings.')
  ok(res, { notifyStatus: status })
}))
adminRouter.delete('/messages/:id', asyncHandler(async (req, res) => {
  await prisma.contactMessage.delete({ where: { id: String(req.params.id) } })
  await logActivity('delete', 'Message', 'Deleted a contact message')
  ok(res, { deleted: true })
}))

// ---- Settings ----
const settingsSchema = z.object({ name: z.string().trim().min(1).max(80).optional(), notificationEmail: z.union([z.string().trim().email().max(254), z.literal('')]).optional() })
adminRouter.get('/settings', asyncHandler(async (req, res) => {
  const recipient = await notificationRecipient()
  ok(res, {
    admin: req.admin, notificationEmail: (await prisma.siteSetting.findUnique({ where: { key: 'notificationEmail' } }))?.value ?? '',
    system: { emailProvider, emailConfigured, hasRecipient: Boolean(recipient), rateLimit: rateLimitMode, uploadTtlHours: env.UPLOAD_ORPHAN_TTL_HOURS, autoCleanup: env.MEDIA_CLEANUP_ENABLED === 'true' },
  })
}))
adminRouter.put('/settings', asyncHandler(async (req, res) => {
  const d = settingsSchema.parse(req.body)
  if (d.name) await prisma.adminUser.update({ where: { id: req.admin!.id }, data: { name: d.name } })
  if (d.notificationEmail !== undefined) await prisma.siteSetting.upsert({ where: { key: 'notificationEmail' }, update: { value: d.notificationEmail }, create: { key: 'notificationEmail', value: d.notificationEmail } })
  await logActivity('settings', 'Settings', 'Updated settings')
  ok(res, { saved: true })
}))
adminRouter.post('/settings/test-email', asyncHandler(async (_req, res) => {
  if (!emailConfigured) throw conflict('Email is not configured on the server (EMAIL_PROVIDER).')
  const to = await notificationRecipient()
  if (!to) throw conflict('Set a notification email address first.')
  try { await sendMail({ to, subject: 'Portfolio test email', text: 'This is a test email from your portfolio admin dashboard. If you can read it, notifications work.' }) }
  catch (e) { console.error('[email] test email failed:', (e as Error).message.slice(0, 200)); throw new AppError(502, 'The test email could not be delivered. Check the server email settings and logs.', 'EMAIL_FAILED') }
  ok(res, { sent: true })
}))
adminRouter.post('/settings/password', asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = passwordSchema.parse(req.body)
  const admin = await prisma.adminUser.findUnique({ where: { id: req.admin!.id } })
  if (!admin || !(await bcrypt.compare(currentPassword, admin.passwordHash))) throw forbidden('Current password is incorrect.')
  const passwordHash = await bcrypt.hash(newPassword, 12)
  await prisma.adminUser.update({ where: { id: admin.id }, data: { passwordHash } })
  await logActivity('settings', 'Settings', 'Changed the admin password')
  // Every older session is now invalid (sessions are tied to the password); this browser gets a fresh one.
  const csrfToken = issueSession(res, admin.id, passwordHash)
  ok(res, { changed: true, csrfToken })
}))

// ---- Storage cleanup (unsaved / orphaned uploads) ----
adminRouter.get('/media/orphans', asyncHandler(async (req, res) => {
  const hours = Math.min(24 * 90, Math.max(1, Number(req.query.hours) || env.UPLOAD_ORPHAN_TTL_HOURS))
  ok(res, await runMediaCleanup({ olderThanHours: hours, dryRun: true }))
}))
adminRouter.post('/media/cleanup', asyncHandler(async (req, res) => {
  const body = z.object({ olderThanHours: z.coerce.number().min(1).max(24 * 90).default(env.UPLOAD_ORPHAN_TTL_HOURS), dryRun: z.boolean().default(false) }).parse(req.body ?? {})
  const result = await runMediaCleanupExclusive({ olderThanHours: body.olderThanHours, dryRun: body.dryRun })
  if (!result) throw conflict('A cleanup is already running. Try again in a moment.')
  if (!body.dryRun) await logActivity('delete', 'Media', `Storage cleanup removed ${result.deleted} unused upload(s)`)
  ok(res, result)
}))

adminRouter.use('/uploads', uploadsRouter)
