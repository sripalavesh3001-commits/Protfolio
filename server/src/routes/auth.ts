import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { prisma } from '../db'
import { asyncHandler, ok, unauthorized } from '../lib/http'
import { clearSession, issueSession, requireAdmin } from '../middleware/auth'
import { loginLimiter } from '../middleware/limits'
import { loginSchema } from '../validation/schemas'
import { logActivity } from '../services/activity'

export const authRouter = Router()
// Compared against when the email is unknown so response time does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12)

authRouter.post('/login', loginLimiter, asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body)
  const admin = await prisma.adminUser.findUnique({ where: { email } })
  const valid = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH)
  if (!admin || !valid) throw unauthorized('Incorrect email or password.')
  await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } })
  const csrfToken = issueSession(res, admin.id, admin.passwordHash)
  await logActivity('login', 'admin', `${admin.email} signed in`)
  ok(res, { admin: { id: admin.id, email: admin.email, name: admin.name }, csrfToken })
}))

authRouter.post('/logout', (_req, res) => { clearSession(res); ok(res, { loggedOut: true }) })

authRouter.get('/me', requireAdmin, (req, res) => ok(res, { admin: req.admin, csrfToken: req.session!.csrf }))
