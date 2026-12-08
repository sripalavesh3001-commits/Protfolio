import { createHash } from 'node:crypto'
import { prisma } from '../db'
import { env } from '../env'

/** A visitor returning within this window counts as the same visit (page refreshes / quick re-opens are not new visits). */
export const SESSION_WINDOW_MS = 30 * 60 * 1000
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptime|monitor|preview|curl|wget|python-requests/i
export const isBot = (userAgent: string | undefined) => !userAgent || BOT.test(userAgent)

export const visitorKey = (anonymousId: string) => createHash('sha256').update(anonymousId.toLowerCase()).digest('hex')

/** Calendar day (YYYY-MM-DD) in the configured analytics time zone. */
export function dayOf(date: Date, tz = env.ANALYTICS_TIMEZONE): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}
/** Adds whole days to a YYYY-MM-DD string (pure calendar arithmetic, no time-zone effects). */
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}
const addMonths = (month: string, n: number) => { const [y, m] = month.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1 + n, 1)); return t.toISOString().slice(0, 7) }

export interface VisitResult { counted: boolean; returning: boolean }

/**
 * Records one visit for an anonymous visitor.
 *  - first time seen        → new Visitor + VisitEvent (new visitor)
 *  - seen again after 30 min → VisitEvent flagged as returning, visitCount + 1
 *  - seen again within 30 min → only lastSeenAt is refreshed (a refresh is not a new visit)
 */
export async function recordVisit(anonymousId: string, now = new Date()): Promise<VisitResult> {
  const key = visitorKey(anonymousId)
  const day = dayOf(now)
  for (let attempt = 0; attempt < 2; attempt++) {
    const existing = await prisma.visitor.findUnique({ where: { visitorKey: key } })
    if (!existing) {
      try {
        await prisma.visitor.create({ data: { visitorKey: key, firstSeenAt: now, lastSeenAt: now, visitCount: 1, visits: { create: { day, isReturning: false, createdAt: now } } } })
        return { counted: true, returning: false }
      } catch (e) {
        if ((e as { code?: string }).code === 'P2002') continue // two simultaneous first requests: the other one won, treat as existing
        throw e
      }
    }
    if (now.getTime() - existing.lastSeenAt.getTime() < SESSION_WINDOW_MS) {
      await prisma.visitor.update({ where: { id: existing.id }, data: { lastSeenAt: now } })
      return { counted: false, returning: true }
    }
    // Compare-and-set on lastSeenAt so concurrent requests cannot both count the same new visit.
    const claimed = await prisma.visitor.updateMany({ where: { id: existing.id, lastSeenAt: existing.lastSeenAt }, data: { lastSeenAt: now, visitCount: { increment: 1 } } })
    if (claimed.count === 0) return { counted: false, returning: true }
    await prisma.visitEvent.create({ data: { visitorId: existing.id, day, isReturning: true, createdAt: now } })
    return { counted: true, returning: true }
  }
  return { counted: false, returning: false }
}

interface DayRow { day: string; visits: number; visitors: number; returning: number }
interface MonthRow { month: string; visits: number; visitors: number; returning: number }

export async function getAnalytics(days: number, months: number, now = new Date()) {
  const today = dayOf(now)
  const fromDay = addDays(today, -(days - 1))
  const thisMonth = today.slice(0, 7)
  const fromMonth = addMonths(thisMonth, -(months - 1))
  const [totalVisits, uniqueVisitors, returningVisitors, todayRows, dailyRows, monthlyRows, first] = await Promise.all([
    prisma.visitEvent.count(),
    prisma.visitor.count(),
    prisma.visitor.count({ where: { visitCount: { gt: 1 } } }),
    prisma.$queryRaw<{ visits: number; visitors: number; returning: number }[]>`
      SELECT COUNT(*)::int AS visits, COUNT(DISTINCT "visitorId")::int AS visitors, COUNT(*) FILTER (WHERE "isReturning")::int AS returning
      FROM "VisitEvent" WHERE "day" = ${today}`,
    prisma.$queryRaw<DayRow[]>`
      SELECT "day", COUNT(*)::int AS visits, COUNT(DISTINCT "visitorId")::int AS visitors, COUNT(*) FILTER (WHERE "isReturning")::int AS returning
      FROM "VisitEvent" WHERE "day" >= ${fromDay} AND "day" <= ${today} GROUP BY "day" ORDER BY "day"`,
    prisma.$queryRaw<MonthRow[]>`
      SELECT SUBSTRING("day", 1, 7) AS month, COUNT(*)::int AS visits, COUNT(DISTINCT "visitorId")::int AS visitors, COUNT(*) FILTER (WHERE "isReturning")::int AS returning
      FROM "VisitEvent" WHERE SUBSTRING("day", 1, 7) >= ${fromMonth} GROUP BY 1 ORDER BY 1`,
    prisma.visitEvent.findFirst({ orderBy: { createdAt: 'asc' }, select: { createdAt: true } }),
  ])
  // Fill days / months that had no visits with zeros so charts have a continuous axis.
  const dMap = new Map(dailyRows.map((r) => [r.day, r]))
  const daily = Array.from({ length: days }, (_, i) => { const day = addDays(fromDay, i); const r = dMap.get(day); return { date: day, visits: r?.visits ?? 0, uniqueVisitors: r?.visitors ?? 0, returningVisits: r?.returning ?? 0 } })
  const mMap = new Map(monthlyRows.map((r) => [r.month, r]))
  const monthly = Array.from({ length: months }, (_, i) => { const month = addMonths(fromMonth, i); const r = mMap.get(month); return { month, visits: r?.visits ?? 0, uniqueVisitors: r?.visitors ?? 0, returningVisits: r?.returning ?? 0 } })
  const t = todayRows[0] ?? { visits: 0, visitors: 0, returning: 0 }
  return {
    totals: { totalVisits, uniqueVisitors, todaysVisitors: t.visitors, todaysVisits: t.visits, returningVisitors, newVisitors: Math.max(0, uniqueVisitors - returningVisitors) },
    daily, monthly, today, timezone: env.ANALYTICS_TIMEZONE, trackingSince: first?.createdAt ?? null, generatedAt: now.toISOString(),
  }
}

export async function getFeedbackSummary() {
  const g = await prisma.exitFeedback.groupBy({ by: ['response'], _count: true })
  const yes = g.find((x) => x.response === 'YES')?._count ?? 0
  const no = g.find((x) => x.response === 'NO')?._count ?? 0
  const total = yes + no
  const pct = (n: number) => (total ? Math.round((n / total) * 1000) / 10 : 0)
  return { yes, no, total, positivePercent: pct(yes), negativePercent: pct(no) }
}
