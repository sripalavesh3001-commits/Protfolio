import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import bcrypt from 'bcryptjs'
import { prisma } from './db'

/** One-time production bootstrap for a newly deployed, empty portfolio database. */
export async function bootstrapEmptyProductionDatabase() {
  if (process.env.PORTFOLIO_INITIALIZE_EMPTY_DB !== 'true') return

  const counts = await Promise.all([
    prisma.skill.count(), prisma.project.count(), prisma.experience.count(), prisma.certification.count(),
    prisma.achievement.count(), prisma.resumeVersion.count(), prisma.socialLink.count(),
  ])

  if (counts.every((count) => count === 0)) {
    console.log('[bootstrap] Empty portfolio database; importing bundled public content once.')
    execFileSync(process.execPath, [resolve('node_modules/tsx/dist/cli.mjs'), 'prisma/seed.ts'], {
      cwd: process.cwd(), stdio: 'inherit',
    })
  } else {
    console.log('[bootstrap] Portfolio content already exists; skipping seed.')
  }

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_INITIAL_PASSWORD
  if (!email || !password) return

  const existingAdmin = await prisma.adminUser.findUnique({ where: { email }, select: { id: true } })
  if (existingAdmin) {
    console.log('[bootstrap] Admin account already exists; skipping account creation.')
    return
  }

  const count = await prisma.adminUser.count()
  if (count > 0) {
    console.log('[bootstrap] Another admin account exists; skipping account creation.')
    return
  }

  const passwordHash = await bcrypt.hash(password, 12)
  await prisma.adminUser.create({
    data: { email, name: process.env.ADMIN_NAME?.trim() || 'Admin', passwordHash },
  })
  delete process.env.ADMIN_INITIAL_PASSWORD
  console.log(`[bootstrap] Initial admin account created for ${email}.`)
}
