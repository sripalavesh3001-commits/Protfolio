/**
 * One-time admin creation. Run:  ADMIN_EMAIL=you@example.com ADMIN_INITIAL_PASSWORD='…' npm run admin:create
 * It refuses to run if an admin already exists. Remove ADMIN_INITIAL_PASSWORD from your environment afterwards.
 */
import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '../db'

const input = z.object({
  ADMIN_EMAIL: z.string().trim().toLowerCase().email('ADMIN_EMAIL must be a valid email'),
  ADMIN_INITIAL_PASSWORD: z.string().min(12, 'ADMIN_INITIAL_PASSWORD must be at least 12 characters')
    .refine((p) => /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p), 'Password needs upper-case, lower-case and a number'),
  ADMIN_NAME: z.string().trim().min(1).max(80).default('Admin'),
}).safeParse(process.env)

async function main() {
  if (!input.success) { for (const i of input.error.issues) console.error(` - ${i.path.join('.')}: ${i.message}`); process.exitCode = 1; return }
  const existing = await prisma.adminUser.count()
  if (existing > 0) { console.error('An admin user already exists. This bootstrap script only works once. Use Settings → Change password in the dashboard.'); process.exitCode = 1; return }
  const { ADMIN_EMAIL, ADMIN_INITIAL_PASSWORD, ADMIN_NAME } = input.data
  await prisma.adminUser.create({ data: { email: ADMIN_EMAIL, name: ADMIN_NAME, passwordHash: await bcrypt.hash(ADMIN_INITIAL_PASSWORD, 12) } })
  console.log(`Admin created for ${ADMIN_EMAIL}. Remove ADMIN_INITIAL_PASSWORD from your environment now.`)
}
main().catch((e) => { console.error(e.message); process.exitCode = 1 }).finally(() => prisma.$disconnect())
