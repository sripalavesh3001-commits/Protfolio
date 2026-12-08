import 'dotenv/config'
import { z } from 'zod'

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters (use a long random string)'),
  JWT_EXPIRES_HOURS: z.coerce.number().positive().max(24 * 30).default(8),
  /** One or more allowed frontend origins, comma separated. */
  FRONTEND_URL: z.string().min(1, 'FRONTEND_URL is required'),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).optional(),
  /** Optional shared rate-limit store (needed when running more than one API instance). */
  REDIS_URL: z.string().optional(),
  /** Contact notification email: none (default) | resend | smtp. Credentials stay on the server. */
  EMAIL_PROVIDER: z.enum(['none', 'resend', 'smtp']).default('none'),
  EMAIL_FROM: z.string().optional(),
  NOTIFY_EMAIL: z.string().email().optional().or(z.literal('')),
  RESEND_API_KEY: z.string().optional(),
  /** Override only for testing against a stub; the default is Resend's real API. */
  RESEND_API_URL: z.string().url().default('https://api.resend.com/emails'),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z.enum(['true', 'false']).default('false'),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  /** Unreferenced uploads older than this many hours count as expired temporary uploads. */
  UPLOAD_ORPHAN_TTL_HOURS: z.coerce.number().min(1).max(24 * 90).default(24),
  /** Run the orphan cleanup automatically (single instance at a time, via a database lock). */
  MEDIA_CLEANUP_ENABLED: z.enum(['true', 'false']).default('false'),
  MEDIA_CLEANUP_INTERVAL_MINUTES: z.coerce.number().min(5).default(360),
  MEDIA_CLEANUP_INITIAL_DELAY_SECONDS: z.coerce.number().min(1).default(60),
  /** IANA time zone used to decide which calendar day a visit belongs to (daily / monthly analytics). */
  ANALYTICS_TIMEZONE: z.string().default('Asia/Kolkata').refine((tz) => { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true } catch { return false } }, 'ANALYTICS_TIMEZONE must be a valid IANA time zone, e.g. Asia/Kolkata'),
  STORAGE_DRIVER: z.enum(['cloudinary', 'memory']).default('cloudinary'),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
})

// A blank value in .env (e.g. `COOKIE_SAME_SITE=` copied from .env.example) means "not set".
const source = Object.fromEntries(Object.entries(process.env).map(([k, v]) => [k, v === '' ? undefined : v]))
const parsed = schema.safeParse(source)
if (!parsed.success) {
  console.error('Invalid environment configuration:')
  for (const i of parsed.error.issues) console.error(` - ${i.path.join('.')}: ${i.message}`)
  process.exit(1)
}
const e = parsed.data
const origins = e.FRONTEND_URL.split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean)
for (const o of origins) { try { new URL(o) } catch { console.error(`FRONTEND_URL contains an invalid URL: ${o}`); process.exit(1) } }
// Refuse the placeholder from .env.example: it is public, so anyone could forge admin sessions with it.
if (/replace-with|changeme|change-me|your-secret|secret-at-least|example/i.test(e.JWT_SECRET)) {
  if (e.NODE_ENV === 'production') { console.error('JWT_SECRET still contains the placeholder text from .env.example. Generate a real random secret.'); process.exit(1) }
  console.warn('[warn] JWT_SECRET looks like the example placeholder. Generate a real random secret before deploying.')
}
if (e.NODE_ENV === 'production') {
  if (e.STORAGE_DRIVER === 'memory') { console.error('STORAGE_DRIVER=memory is for tests only and cannot be used in production.'); process.exit(1) }
}
if (e.EMAIL_PROVIDER === 'resend' && !(e.RESEND_API_KEY && e.EMAIL_FROM)) { console.error('EMAIL_PROVIDER=resend requires RESEND_API_KEY and EMAIL_FROM.'); process.exit(1) }
if (e.EMAIL_PROVIDER === 'smtp' && !(e.SMTP_HOST && e.EMAIL_FROM)) { console.error('EMAIL_PROVIDER=smtp requires SMTP_HOST and EMAIL_FROM.'); process.exit(1) }
if (e.STORAGE_DRIVER === 'cloudinary' && e.NODE_ENV !== 'test' && !(e.CLOUDINARY_CLOUD_NAME && e.CLOUDINARY_API_KEY && e.CLOUDINARY_API_SECRET)) {
  console.warn('[warn] Cloudinary credentials are not set: file uploads will be rejected until CLOUDINARY_* variables are configured.')
}

export const env = {
  ...e,
  isProd: e.NODE_ENV === 'production',
  origins,
  cloudinaryConfigured: Boolean(e.CLOUDINARY_CLOUD_NAME && e.CLOUDINARY_API_KEY && e.CLOUDINARY_API_SECRET),
}
