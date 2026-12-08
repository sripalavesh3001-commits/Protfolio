import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ZodError } from 'zod'
import { env } from '../env'
import { AppError } from '../lib/http'

export const notFoundHandler: RequestHandler = (_req, res) => { res.status(404).json({ ok: false, error: { code: 'NOT_FOUND', message: 'Route not found' } }) }

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError)
    return void res.status(400).json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Please correct the highlighted fields.', details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) } })
  if (err instanceof AppError) return void res.status(err.status).json({ ok: false, error: { code: err.code, message: err.message, details: err.details } })
  const code = (err as { code?: string }).code
  if (code === 'P2002') return void res.status(409).json({ ok: false, error: { code: 'CONFLICT', message: 'A record with this unique value (for example the slug) already exists.' } })
  if (code === 'P2025') return void res.status(404).json({ ok: false, error: { code: 'NOT_FOUND', message: 'Record not found' } })
  if ((err as { type?: string }).type === 'entity.too.large') return void res.status(413).json({ ok: false, error: { code: 'TOO_LARGE', message: 'Request body is too large' } })
  if ((err as { type?: string }).type === 'entity.parse.failed') return void res.status(400).json({ ok: false, error: { code: 'BAD_JSON', message: 'Malformed JSON body' } })
  if ((err as { code?: string }).code === 'LIMIT_FILE_SIZE') return void res.status(413).json({ ok: false, error: { code: 'TOO_LARGE', message: 'File is too large. Images can be up to 5 MB, documents up to 10 MB.' } })
  if ((err as { name?: string }).name === 'MulterError') return void res.status(400).json({ ok: false, error: { code: 'UPLOAD_ERROR', message: (err as Error).message } })
  console.error('[error]', env.isProd ? (err as Error).message : err)
  res.status(500).json({ ok: false, error: { code: 'INTERNAL', message: 'Something went wrong on the server.' } })
}
