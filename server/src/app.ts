import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { prisma } from './db'
import { env } from './env'
import { errorHandler, notFoundHandler } from './middleware/error'
import { adminRouter } from './routes/admin'
import { authRouter } from './routes/auth'
import { publicRouter } from './routes/public'
import { memoryFiles } from './storage/memory'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', 1) // Render / Vercel sit behind a proxy: needed for correct client IPs in rate limiting
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
  app.use(cors({
    origin: (origin, cb) => cb(null, !origin || env.origins.includes(origin.replace(/\/$/, ''))),
    credentials: true, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'X-CSRF-Token'], maxAge: 600,
  }))
  // Compact access log: method, path (no query string), status, duration. Never headers, cookies or bodies.
  if (env.NODE_ENV !== 'test') app.use((req, res, next) => { const t = Date.now(); res.on('finish', () => console.log(`[req] ${req.method} ${req.path} ${res.statusCode} ${Date.now() - t}ms`)); next() })
  app.use(express.json({ limit: '1mb' }))
  app.use(cookieParser())

  app.get('/api/health', async (_req, res) => {
    try { await prisma.$queryRaw`SELECT 1`; res.json({ ok: true, data: { status: 'up' } }) }
    catch { res.status(503).json({ ok: false, error: { code: 'DB_DOWN', message: 'Database unavailable' } }) }
  })
  // Responses that depend on the session must never be cached by browsers or proxies.
  app.use(['/api/auth', '/api/admin'], (_req, res, next) => { res.set('Cache-Control', 'no-store'); next() })
  app.use('/api/auth', authRouter)
  app.use('/api/public', publicRouter)
  app.use('/api/admin', adminRouter)

  if (env.STORAGE_DRIVER === 'memory') {
    app.get(/^\/__test-files\/(.+)$/, (req, res) => {
      const f = memoryFiles.get(String(req.params[0]))
      if (!f) return void res.status(404).end()
      res.type(f.mimeType).send(f.buffer)
    })
  }
  app.use(notFoundHandler)
  app.use(errorHandler)
  return app
}
