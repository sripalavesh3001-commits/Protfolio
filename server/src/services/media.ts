import { prisma } from '../db'
import { storage } from '../storage'

/** Collects every string found anywhere inside a value (used to find file URLs inside records and JSON blocks). */
export function collectStrings(value: unknown, out = new Set<string>()): Set<string> {
  if (typeof value === 'string') out.add(value)
  else if (Array.isArray(value)) value.forEach((v) => collectStrings(v, out))
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => collectStrings(v, out))
  return out
}

/** [table, text-expression columns] checked when deciding whether an uploaded file is still used. */
const REFERENCES: [string, string[]][] = [
  ['Skill', ['"imageUrl"']],
  ['Project', ['"thumbnailUrl"', '"images"::text', '"sections"::text']],
  ['Experience', ['"images"::text', '"documents"::text']],
  ['Certification', ['"imageUrl"', '"images"::text', '"fileUrl"']],
  ['Achievement', ['"images"::text', '"documents"::text']],
  ['ResumeVersion', ['"fileUrl"']],
]

export async function isUrlReferenced(url: string): Promise<boolean> {
  for (const [table, cols] of REFERENCES) {
    const where = cols.map((c) => `position($1 in coalesce(${c}, '')) > 0`).join(' OR ')
    const rows = await prisma.$queryRawUnsafe<unknown[]>(`SELECT 1 FROM "${table}" WHERE ${where} LIMIT 1`, url)
    if (rows.length) return true
  }
  return false
}

export async function deleteAssetIfUnreferenced(url: string): Promise<boolean> {
  const asset = await prisma.mediaAsset.findUnique({ where: { url } })
  if (!asset) return false
  if (await isUrlReferenced(url)) return false
  try { await storage.remove(asset.publicId, asset.resourceType as 'image' | 'raw') } catch (e) { console.error('[media] storage delete failed:', (e as Error).message); return false }
  await prisma.mediaAsset.delete({ where: { id: asset.id } })
  return true
}

/** After a record changed/deleted: remove files that were referenced by the old record but are now orphaned. */
export async function cleanupRemovedFiles(before: unknown, after?: unknown) {
  const oldUrls = collectStrings(before)
  const keep = after ? collectStrings(after) : new Set<string>()
  const candidates = [...oldUrls].filter((u) => !keep.has(u) && /^https?:\/\//.test(u))
  if (!candidates.length) return
  const assets = await prisma.mediaAsset.findMany({ where: { url: { in: candidates } }, select: { url: true } })
  for (const a of assets) await deleteAssetIfUnreferenced(a.url)
}
