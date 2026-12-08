import { prisma } from '../db'
import { storage } from '../storage'
import { isUrlReferenced } from './media'

const LOCK_ID = 727_274_101 // arbitrary application-wide advisory lock key

export interface OrphanInfo { id: string; originalName: string; url: string; bytes: number; createdAt: Date }
export interface CleanupResult { cutoff: string; scanned: number; orphans: OrphanInfo[]; deleted: number; failed: number; dryRun: boolean }

/**
 * Finds uploads that no record references (unsaved/temporary uploads) and are older than `olderThanHours`.
 * Files referenced by ANY record (published or draft) are never touched. The reference is re-checked right
 * before each deletion, so a file attached a moment ago is kept.
 */
export async function runMediaCleanup({ olderThanHours, dryRun }: { olderThanHours: number; dryRun: boolean }): Promise<CleanupResult> {
  const cutoff = new Date(Date.now() - olderThanHours * 3_600_000)
  const candidates = await prisma.mediaAsset.findMany({ where: { createdAt: { lt: cutoff } }, orderBy: { createdAt: 'asc' }, take: 2000 })
  const orphans: OrphanInfo[] = []
  let deleted = 0, failed = 0
  for (const a of candidates) {
    if (await isUrlReferenced(a.url)) continue
    orphans.push({ id: a.id, originalName: a.originalName, url: a.url, bytes: a.bytes, createdAt: a.createdAt })
    if (dryRun) continue
    try {
      if (await isUrlReferenced(a.url)) { orphans.pop(); continue }
      await storage.remove(a.publicId, a.resourceType as 'image' | 'raw')
      await prisma.mediaAsset.delete({ where: { id: a.id } })
      deleted++
    } catch (e) { failed++; console.error(`[media-cleanup] could not delete ${a.id}: ${(e as Error).message.slice(0, 160)}`) }
  }
  return { cutoff: cutoff.toISOString(), scanned: candidates.length, orphans, deleted, failed, dryRun }
}

/** Same as above but guarded by a PostgreSQL advisory lock so only one API instance cleans at a time. Returns null if another run holds the lock. */
export async function runMediaCleanupExclusive(opts: { olderThanHours: number; dryRun: boolean }): Promise<CleanupResult | null> {
  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ locked: boolean }[]>`SELECT pg_try_advisory_xact_lock(${LOCK_ID}) AS locked`
    if (!rows[0]?.locked) return null
    return runMediaCleanup(opts)
  }, { timeout: 5 * 60_000, maxWait: 5_000 })
}
