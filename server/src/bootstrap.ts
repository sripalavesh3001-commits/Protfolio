import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import bcrypt from 'bcryptjs'
import { prisma } from './db'

/** One-time production bootstrap for the versioned portfolio content bundle. */
export async function bootstrapEmptyProductionDatabase() {
  if (process.env.PORTFOLIO_SEED_CONTENT_ONCE !== 'true') return

  const seedMarker = 'portfolio-content-bootstrap-2026-12'
  const marker = await prisma.siteSetting.findUnique({ where: { key: seedMarker }, select: { value: true } })
  if (!marker) {
    console.log('[bootstrap] Applying bundled portfolio content once; CMS records without refresh markers are preserved.')
    execFileSync(process.execPath, [resolve('node_modules/tsx/dist/cli.mjs'), 'prisma/seed.ts'], {
      cwd: process.cwd(), stdio: 'inherit',
    })
    await prisma.siteSetting.upsert({ where: { key: seedMarker }, update: {}, create: { key: seedMarker, value: 'complete' } })
  } else {
    console.log('[bootstrap] Versioned content seed already applied; skipping.')
  }

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_INITIAL_PASSWORD
  if (!email || !password) return

  const existingAdmin = await prisma.adminUser.findUnique({ where: { email }, select: { id: true } })
  if (process.env.PORTFOLIO_RESET_ADMIN_PASSWORD_ONCE === 'true' && existingAdmin) {
    const resetMarker = 'portfolio-admin-password-reset-2026-12'
    const completedReset = await prisma.siteSetting.findUnique({ where: { key: resetMarker }, select: { value: true } })
    if (!completedReset) {
      const passwordHash = await bcrypt.hash(password, 12)
      await prisma.adminUser.update({ where: { id: existingAdmin.id }, data: { passwordHash } })
      await prisma.siteSetting.create({ data: { key: resetMarker, value: 'complete' } })
      delete process.env.ADMIN_INITIAL_PASSWORD
      console.log(`[bootstrap] Admin password reset once for ${email}.`)
      return
    }
    console.log('[bootstrap] One-time admin password reset already applied; skipping.')
    delete process.env.ADMIN_INITIAL_PASSWORD
    return
  }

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
