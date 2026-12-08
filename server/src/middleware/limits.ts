import rateLimit, { type Options } from 'express-rate-limit'
import { RedisStore } from 'rate-limit-redis'
import { createClient } from 'redis'
import { env } from '../env'

/** "redis" = limits shared by every API instance. "memory" = per-instance only (fine for a single instance). */
export let rateLimitMode: 'redis' | 'memory' = 'memory'
let client: { sendCommand(args: string[]): Promise<unknown>; quit(): Promise<unknown> } | null = null

if (env.REDIS_URL) {
  const c = createClient({ url: env.REDIS_URL, socket: { connectTimeout: 5000, reconnectStrategy: (n) => Math.min(n * 200, 5000) } })
  c.on('error', (e) => console.error('[redis] error:', e.message))
  try {
    await Promise.race([c.connect(), new Promise((_, reject) => setTimeout(() => reject(new Error('connection timed out')), 6000))])
    client = c; rateLimitMode = 'redis'
    console.log('[rate-limit] using Redis (shared across instances)')
  } catch (e) {
    c.destroy()
    console.error(`[rate-limit] Redis unavailable (${(e as Error).message}); falling back to PER-INSTANCE in-memory limits.`)
  }
}
if (rateLimitMode === 'memory' && env.isProd) console.warn('[warn] Rate limiting is in-memory and per instance. Set REDIS_URL to share limits across several API instances.')

export async function closeRateLimitStore() { try { await client?.quit() } catch { /* ignore */ } }

const store = (prefix: string): Partial<Options> => client
  ? { store: new RedisStore({ sendCommand: (...args: string[]) => client!.sendCommand(args) as never, prefix: `rl:${prefix}:` }), passOnStoreError: true }
  : {}

const handler = (message: string) => (_req: unknown, res: { status: (n: number) => { json: (b: unknown) => void } }) =>
  res.status(429).json({ ok: false, error: { code: 'RATE_LIMITED', message } })
const base = { standardHeaders: 'draft-7', legacyHeaders: false } as const

export const loginLimiter = rateLimit({ ...base, ...store('login'), windowMs: 15 * 60 * 1000, limit: 8, skipSuccessfulRequests: true, handler: handler('Too many sign-in attempts. Please try again in a few minutes.') })
export const contactLimiter = rateLimit({ ...base, ...store('contact'), windowMs: 60 * 60 * 1000, limit: 5, handler: handler('You have sent several messages recently. Please try again later.') })
export const publicLimiter = rateLimit({ ...base, ...store('public'), windowMs: 60 * 1000, limit: 240, handler: handler('Too many requests. Please slow down.') })
export const adminLimiter = rateLimit({ ...base, ...store('admin'), windowMs: 60 * 1000, limit: 600, handler: handler('Too many requests. Please slow down.') })
export const uploadLimiter = rateLimit({ ...base, ...store('upload'), windowMs: 10 * 60 * 1000, limit: 100, handler: handler('Too many uploads. Please wait a moment.') })
export const trackLimiter = rateLimit({ ...base, ...store('track'), windowMs: 60 * 60 * 1000, limit: 120, handler: handler('Too many requests. Please slow down.') })
export const feedbackLimiter = rateLimit({ ...base, ...store('feedback'), windowMs: 60 * 60 * 1000, limit: 20, handler: handler('Too many feedback submissions. Please try again later.') })
