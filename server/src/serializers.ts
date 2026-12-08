/** Maps database rows to the exact shapes the public React components already use. Never include admin-only fields here. */
type Row = Record<string, any>
const strip = (o: Row): Row => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined))

export const skillPublic = (r: Row) => strip({ id: r.slug, name: r.name, category: r.category, level: r.level, summary: r.summary, description: r.description, icon: r.icon, image: r.imageUrl ? { src: r.imageUrl, alt: r.imageAlt || `${r.name} skill` } : null, displayOrder: r.displayOrder })

export const projectPublic = (r: Row) => strip({
  id: r.id, slug: r.slug, title: r.title, category: r.category, status: r.status,
  thumbnail: strip({ image: r.thumbnailUrl || r.images?.[0]?.src, alt: r.thumbnailAlt || r.images?.[0]?.alt || r.title, visual: r.visual }),
  overview: r.overview, images: r.images, facts: r.facts, notice: r.notice, sections: r.sections, displayOrder: r.displayOrder,
})

export const experiencePublic = (r: Row) => strip({
  id: r.id, slug: r.slug, title: r.title, organization: r.organization, category: r.category, type: r.type, role: r.role,
  startDate: r.startDate, endDate: r.endDate, ongoing: r.ongoing, overview: r.overview,
  activities: r.activities, technicalExposure: r.technicalExposure, learned: r.learned, skillsDeveloped: r.skillsDeveloped, keyLearnings: r.keyLearnings,
  images: r.images, documents: r.documents, status: r.status, notice: r.notice, displayOrder: r.displayOrder, published: true,
})

export const certificationPublic = (r: Row) => strip({
  id: r.id, slug: r.slug, title: r.title, issuer: r.issuer, category: r.category, issueDate: r.issueDate, duration: r.duration,
  description: r.description, overview: r.overview, topics: r.topics, skills: r.skills,
  image: r.imageUrl ? { src: r.imageUrl, alt: r.imageAlt || `Certificate: ${r.title}` } : null,
  images: r.images,
  file: r.fileUrl ? { url: r.fileUrl, kind: r.fileKind ?? 'pdf' } : null,
  displayOrder: r.displayOrder, published: true,
})

export const achievementPublic = (r: Row) => strip({
  id: r.id, slug: r.slug, title: r.title, category: r.category, award: r.award, event: r.event, organizer: r.organizer, date: r.date,
  description: r.description, overview: r.overview, challenge: r.challenge, contribution: r.contribution,
  team: r.team ? strip(r.team) : null, outcome: r.outcome, images: r.images, documents: r.documents, displayOrder: r.displayOrder, published: true,
})

export const resumePublic = (r: Row) => strip({ id: r.id, title: r.title, description: r.description, fileUrl: r.fileUrl, lastUpdated: r.lastUpdated, isCurrent: true, published: true })
