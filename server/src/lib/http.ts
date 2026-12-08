import type { NextFunction, Request, RequestHandler, Response } from 'express'

export class AppError extends Error {
  constructor(public status: number, message: string, public code = 'ERROR', public details?: unknown) { super(message) }
}
export const badRequest = (m: string, details?: unknown) => new AppError(400, m, 'BAD_REQUEST', details)
export const unauthorized = (m = 'Authentication required') => new AppError(401, m, 'UNAUTHORIZED')
export const forbidden = (m = 'Forbidden') => new AppError(403, m, 'FORBIDDEN')
export const notFound = (m = 'Not found') => new AppError(404, m, 'NOT_FOUND')
export const conflict = (m: string) => new AppError(409, m, 'CONFLICT')

/** Consistent envelope: { ok: true, data } on success, { ok: false, error } on failure. */
export const ok = (res: Response, data: unknown, status = 200) => res.status(status).json({ ok: true, data })

export const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => { fn(req, res, next).catch(next) }

export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item'
