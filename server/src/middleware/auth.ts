import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { prisma } from '../db'
import { env } from '../env'
import { forbidden, unauthorized } from '../lib/http'

export const COOKIE_NAME = 'pf_session'
export interface Session { adminId: string; csrf: string }
declare module 'express-serve-static-core' { interface Request { admin?: { id: string; email: string; name: string }; session?: Session } }

const sameSite = (env.COOKIE_SAME_SITE ?? (env.isProd ? 'none' : 'lax')) as 'lax' | 'strict' | 'none'
export const cookieOptions = { httpOnly: true, secure: env.isProd || sameSite === 'none', sameSite, path: '/', maxAge: env.JWT_EXPIRES_HOURS * 3600 * 1000 } as const

/** Changes whenever the password changes, so every older session stops working. */
const pwVersion = (passwordHash: string) => createHash('sha256').update(passwordHash).digest('hex').slice(0, 16)

export function issueSession(res: Response, adminId: string, passwordHash: string): string {
  const csrf = randomBytes(24).toString('hex')
  const token = jwt.sign({ sub: adminId, csrf, pv: pwVersion(passwordHash) }, env.JWT_SECRET, { algorithm: 'HS256', expiresIn: Math.max(1, Math.round(env.JWT_EXPIRES_HOURS * 3600)) })
  res.cookie(COOKIE_NAME, token, cookieOptions)
  return csrf
}
export const clearSession = (res: Response) => res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: undefined })

const safeEq = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

/** Verifies the HttpOnly session cookie, loads the admin from the DB, and enforces CSRF + Origin for unsafe methods. */
export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[COOKIE_NAME]
    if (!token) throw unauthorized()
    let payload: jwt.JwtPayload
    try { payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as jwt.JwtPayload } catch { throw unauthorized('Session expired. Please sign in again.') }
    const admin = await prisma.adminUser.findUnique({ where: { id: String(payload.sub) }, select: { id: true, email: true, name: true, passwordHash: true } })
    if (!admin || payload.pv !== pwVersion(admin.passwordHash)) throw unauthorized('Session expired. Please sign in again.')
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const origin = req.get('origin')
      if (origin && !env.origins.includes(origin.replace(/\/$/, ''))) throw forbidden('Origin not allowed')
      const header = req.get('x-csrf-token') ?? ''
      if (!header || !safeEq(header, String(payload.csrf ?? ''))) throw forbidden('Invalid or missing CSRF token')
    }
    req.admin = { id: admin.id, email: admin.email, name: admin.name }
    req.session = { adminId: admin.id, csrf: String(payload.csrf) }
    next()
  } catch (e) { next(e) }
}
