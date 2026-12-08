import nodemailer, { type Transporter } from 'nodemailer'
import { prisma } from '../db'
import { env } from '../env'

export interface Mail { to: string; subject: string; text: string; replyTo?: string }
export const emailProvider = env.EMAIL_PROVIDER
export const emailConfigured = env.EMAIL_PROVIDER !== 'none'

let transport: Transporter | undefined
const smtp = () => (transport ??= nodemailer.createTransport({
  host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_SECURE === 'true',
  auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000,
}))

/** Removes credentials from an error message before it is logged. */
function safeError(e: unknown): string {
  let m = e instanceof Error ? e.message : String(e)
  for (const secret of [env.RESEND_API_KEY, env.SMTP_PASS, env.SMTP_USER]) if (secret) m = m.split(secret).join('[redacted]')
  return m.slice(0, 200)
}

/** Sends one email through the configured provider. Throws on failure. */
export async function sendMail(m: Mail): Promise<void> {
  if (!emailConfigured) throw new Error('Email is not configured')
  if (env.EMAIL_PROVIDER === 'resend') {
    const res = await fetch(env.RESEND_API_URL, {
      method: 'POST', signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [m.to], subject: m.subject, text: m.text, ...(m.replyTo ? { reply_to: m.replyTo } : {}) }),
    })
    if (!res.ok) throw new Error(`Resend responded with HTTP ${res.status}`)
    return
  }
  await smtp().sendMail({ from: env.EMAIL_FROM, to: m.to, subject: m.subject, text: m.text, replyTo: m.replyTo })
}

/** Address that receives notifications: the dashboard setting first, then NOTIFY_EMAIL. */
export async function notificationRecipient(): Promise<string | undefined> {
  const s = await prisma.siteSetting.findUnique({ where: { key: 'notificationEmail' } })
  return s?.value?.trim() || env.NOTIFY_EMAIL || undefined
}

interface MessageRow { id: string; name: string; email: string; subject: string; message: string; createdAt: Date }

/**
 * Emails the admin about a stored message and records the outcome. It never throws, and the message is already
 * saved before this runs, so a delivery failure can never lose a submission.
 */
export async function notifyNewMessage(msg: MessageRow): Promise<'sent' | 'failed' | 'none'> {
  try {
    const to = await notificationRecipient()
    if (!emailConfigured || !to) return 'none'
    await sendMail({
      to, replyTo: msg.email, subject: `New portfolio message: ${msg.subject}`.slice(0, 200),
      text: `You received a new message through your portfolio contact form.\n\nFrom: ${msg.name} <${msg.email}>\nSubject: ${msg.subject}\nReceived: ${msg.createdAt.toISOString()}\n\n${msg.message}\n\n— Manage messages in your admin dashboard.`,
    })
    await prisma.contactMessage.update({ where: { id: msg.id }, data: { notifyStatus: 'sent', notifiedAt: new Date() } })
    return 'sent'
  } catch (e) {
    console.error(`[email] notification for message ${msg.id} failed: ${safeError(e)}`)
    try { await prisma.contactMessage.update({ where: { id: msg.id }, data: { notifyStatus: 'failed' } }) } catch { /* message row may be gone */ }
    return 'failed'
  }
}
