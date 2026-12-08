import { Router } from 'express'
import multer from 'multer'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import { prisma } from '../db'
import { asyncHandler, badRequest, conflict, notFound, ok, slugify } from '../lib/http'
import { uploadLimiter } from '../middleware/limits'
import { isUrlReferenced } from '../services/media'
import { logActivity } from '../services/activity'
import { storage } from '../storage'

type Kind = 'pdf' | 'png' | 'jpeg' | 'webp' | 'gif'
/** Detects the real type from the file's first bytes; the client-declared type is never trusted. */
export function sniff(b: Buffer): { kind: Kind; mime: string; ext: string } | null {
  if (b.length < 12) return null
  if (b.subarray(0, 5).toString('latin1') === '%PDF-') return { kind: 'pdf', mime: 'application/pdf', ext: 'pdf' }
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { kind: 'png', mime: 'image/png', ext: 'png' }
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { kind: 'jpeg', mime: 'image/jpeg', ext: 'jpg' }
  const head = b.subarray(0, 6).toString('latin1')
  if (head === 'GIF87a' || head === 'GIF89a') return { kind: 'gif', mime: 'image/gif', ext: 'gif' }
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return { kind: 'webp', mime: 'image/webp', ext: 'webp' }
  return null
}

const MB = 1024 * 1024
const RULES = {
  image: { kinds: ['png', 'jpeg', 'webp'], max: 5 * MB }, // JPG/JPEG, PNG, WEBP only
  document: { kinds: ['pdf', 'png', 'jpeg', 'webp'], max: 10 * MB },
  resume: { kinds: ['pdf'], max: 5 * MB },
} as const
const FOLDERS = ['skills', 'projects', 'experience', 'certificates', 'achievements', 'resume', 'misc'] as const

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * MB, files: 1, fields: 5 } })
export const uploadsRouter = Router()

uploadsRouter.post('/', uploadLimiter, upload.single('file'), asyncHandler(async (req, res) => {
  const file = req.file
  if (!file) throw badRequest('Choose a file to upload.')
  const category = String(req.body?.category ?? 'image') as keyof typeof RULES
  const rule = RULES[category]
  if (!rule) throw badRequest('Unknown upload category.')
  const folderRaw = String(req.body?.folder ?? 'misc')
  const folder = (FOLDERS as readonly string[]).includes(folderRaw) ? folderRaw : 'misc'
  const type = sniff(file.buffer)
  if (!type || !(rule.kinds as readonly string[]).includes(type.kind)) throw badRequest(`This file type is not allowed here. Allowed: ${rule.kinds.join(', ').toUpperCase()}.`)
  if (file.size > rule.max) throw badRequest(`File is too large. The limit is ${rule.max / MB} MB.`)

  const base = `${slugify(path.parse(file.originalname).name).slice(0, 40)}-${randomBytes(4).toString('hex')}`
  const resourceType = type.kind === 'pdf' ? 'raw' : 'image'
  const publicId = resourceType === 'raw' ? `${base}.${type.ext}` : base
  const stored = await storage.upload({ buffer: file.buffer, publicId, folder: `portfolio/${folder}`, resourceType, mimeType: type.mime })
  let asset
  try {
    asset = await prisma.mediaAsset.create({
    data: { publicId: stored.publicId, url: stored.url, resourceType, format: stored.format ?? type.ext, bytes: stored.bytes, mimeType: type.mime, originalName: slugify(path.parse(file.originalname).name) + '.' + type.ext, folder, width: stored.width, height: stored.height },
    })
  } catch (e) {
    // The file is in storage but has no database record: remove it so it cannot become an untracked orphan.
    try { await storage.remove(stored.publicId, resourceType) } catch { /* best effort */ }
    throw e
  }
  await logActivity('upload', 'Media', `Uploaded ${asset.originalName}`, asset.id)
  ok(res, asset, 201)
}))

uploadsRouter.delete('/:id', asyncHandler(async (req, res) => {
  const asset = await prisma.mediaAsset.findUnique({ where: { id: String(req.params.id) } })
  if (!asset) throw notFound('File not found')
  if (await isUrlReferenced(asset.url)) throw conflict('This file is still used by published or draft content and cannot be deleted.')
  await storage.remove(asset.publicId, asset.resourceType as 'image' | 'raw')
  await prisma.mediaAsset.delete({ where: { id: asset.id } })
  await logActivity('delete', 'Media', `Deleted file ${asset.originalName}`, asset.id)
  ok(res, { deleted: true })
}))
