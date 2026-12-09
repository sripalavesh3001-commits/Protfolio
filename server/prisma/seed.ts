/** Idempotent seed: loads the portfolio content that existed in Phase 8 (exported to seed-data/*.json). Run: npm run seed */
import 'dotenv/config'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { prisma } from '../src/db'

const read = <T>(n: string): T => JSON.parse(readFileSync(fileURLToPath(new URL(`./seed-data/${n}.json`, import.meta.url)), 'utf8'))
type R = Record<string, any>

async function main() {
  for (const s of read<R[]>('skills')) {
    const data = { slug: s.id, name: s.name, category: s.category, level: s.level, summary: s.summary, description: s.description, icon: s.icon, imageUrl: s.image?.src ?? null, imageAlt: s.image?.alt ?? null, displayOrder: s.displayOrder, published: s.published ?? true }
    await prisma.skill.upsert({ where: { slug: s.id }, update: s.refresh ? data : {}, create: data })
  }
  for (const p of read<R[]>('projects')) {
    const data = {
      slug: p.slug, title: p.title, category: p.category, status: p.status, thumbnailUrl: p.thumbnail?.image ?? null, thumbnailAlt: p.thumbnail?.alt ?? '', visual: p.thumbnail?.visual ?? 'simulation',
      overview: p.overview, facts: p.facts ?? [], images: p.images ?? [], notice: p.notice ?? null, sections: p.sections ?? [], displayOrder: p.displayOrder, published: p.published ?? true,
    }
    const previous = p.previousSlug ? await prisma.project.findUnique({ where: { slug: p.previousSlug }, select: { id: true } }) : null
    if (previous) await prisma.project.update({ where: { id: previous.id }, data })
    else await prisma.project.upsert({ where: { slug: p.slug }, update: p.refresh ? data : {}, create: data })
  }
  for (const e of read<R[]>('experiences')) {
    const data = {
      slug: e.slug, title: e.title, organization: e.organization, category: e.category, type: e.type, role: e.role ?? null, startDate: e.startDate ?? null, endDate: e.endDate ?? null, ongoing: e.ongoing ?? false,
      overview: e.overview ?? null, activities: e.activities ?? [], technicalExposure: e.technicalExposure ?? [], learned: e.learned ?? [], skillsDeveloped: e.skillsDeveloped ?? [], keyLearnings: e.keyLearnings ?? [],
      images: e.images ?? [], documents: e.documents ?? [], status: e.status ?? 'confirmed', notice: e.notice ?? null, displayOrder: e.displayOrder, published: e.published ?? true,
    }
    await prisma.experience.upsert({ where: { slug: e.slug }, update: e.refresh ? data : {}, create: data })
  }
  for (const c of read<R[]>('certifications')) {
    const data = {
      slug: c.slug, title: c.title, issuer: c.issuer, category: c.category, issueDate: c.issueDate ?? null, duration: c.duration ?? null, description: c.description ?? null, overview: c.overview ?? null,
      topics: c.topics ?? [], skills: c.skills ?? [], imageUrl: c.image?.src ?? null, imageAlt: c.image?.alt ?? null, fileUrl: c.file?.url ?? null, fileKind: c.file?.kind ?? null, displayOrder: c.displayOrder, published: c.published ?? true,
    }
    await prisma.certification.upsert({ where: { slug: c.slug }, update: c.refresh ? data : {}, create: data })
  }
  for (const a of read<R[]>('achievements'))
    await prisma.achievement.upsert({ where: { slug: a.slug }, update: {}, create: {
      slug: a.slug, title: a.title, category: a.category, award: a.award ?? null, event: a.event ?? null, organizer: a.organizer ?? null, date: a.date ?? null, description: a.description ?? null, overview: a.overview ?? null,
      challenge: a.challenge ?? null, contribution: a.contribution ?? null, team: a.team ?? undefined, outcome: a.outcome ?? null, images: a.images ?? [], documents: a.documents ?? [], displayOrder: a.displayOrder, published: a.published ?? true } })
  if ((await prisma.resumeVersion.count()) === 0)
    for (const r of read<R[]>('resumes'))
      await prisma.resumeVersion.create({ data: { title: r.title, description: r.description ?? null, fileUrl: r.fileUrl, lastUpdated: r.lastUpdated ?? null, isCurrent: !!r.isCurrent, published: !!r.published } })
  const contact = read<{ contactInfo: R; socialLinks: R[] }>('contact')
  const ci = contact.contactInfo
  await prisma.contactInfo.upsert({ where: { id: 'main' }, update: {}, create: { id: 'main', email: ci.email ?? '', phone: ci.phone ?? '', location: ci.location ?? '', availability: ci.availability ?? '' } })
  if ((await prisma.socialLink.count()) === 0)
    for (const s of contact.socialLinks)
      await prisma.socialLink.create({ data: { platform: s.platform, label: s.label, url: s.url ?? '', displayOrder: s.displayOrder, published: s.published ?? true } })
  const counts = await Promise.all([prisma.skill.count(), prisma.project.count(), prisma.experience.count(), prisma.certification.count(), prisma.achievement.count(), prisma.resumeVersion.count(), prisma.socialLink.count()])
  console.log('Seed complete → skills/projects/experiences/certifications/achievements/resumes/socialLinks:', counts.join('/'))
}
main().catch((e) => { console.error(e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
