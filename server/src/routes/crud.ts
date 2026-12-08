/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Router } from 'express'
import type { ZodTypeAny } from 'zod'
import { asyncHandler, notFound, ok, slugify, badRequest } from '../lib/http'
import { cleanupRemovedFiles } from '../services/media'
import { logActivity } from '../services/activity'

interface CrudOptions { path: string; entity: string; model: any; schema: ZodTypeAny; titleField: string; hasSlug?: boolean }

async function uniqueSlug(model: any, base: string, ignoreId?: string): Promise<string> {
  const root = slugify(base)
  for (let i = 0; i < 200; i++) {
    const candidate = i === 0 ? root : `${root}-${i + 1}`
    const hit = await model.findUnique({ where: { slug: candidate } })
    if (!hit || hit.id === ignoreId) return candidate
  }
  return `${root}-${Date.now()}`
}

/** Registers list / get / create / update / publish-toggle / delete for a content module. */
export function crud(router: Router, o: CrudOptions) {
  const { path, entity, model } = o
  const label = (r: any) => String(r?.[o.titleField] ?? r?.id)

  router.get(path, asyncHandler(async (_req, res) => ok(res, await model.findMany({ orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }] }))))

  router.get(`${path}/:id`, asyncHandler(async (req, res) => {
    const r = await model.findUnique({ where: { id: String(req.params.id) } })
    if (!r) throw notFound(`${entity} not found`)
    ok(res, r)
  }))

  router.post(path, asyncHandler(async (req, res) => {
    const data: any = o.schema.parse(req.body)
    if (o.hasSlug) data.slug = data.slug ? await uniqueSlug(model, data.slug) === data.slug ? data.slug : data.slug : await uniqueSlug(model, String(data[o.titleField]))
    const rec = await model.create({ data })
    await logActivity('create', entity, `Created ${entity.toLowerCase()} “${label(rec)}”`, rec.id)
    ok(res, rec, 201)
  }))

  router.put(`${path}/:id`, asyncHandler(async (req, res) => {
    const id = String(req.params.id)
    const existing = await model.findUnique({ where: { id } })
    if (!existing) throw notFound(`${entity} not found`)
    const data: any = o.schema.parse(req.body)
    if (o.hasSlug) data.slug = data.slug || existing.slug
    const rec = await model.update({ where: { id }, data })
    await cleanupRemovedFiles(existing, rec)
    await logActivity('update', entity, `Updated ${entity.toLowerCase()} “${label(rec)}”`, id)
    ok(res, rec)
  }))

  router.patch(`${path}/:id/publish`, asyncHandler(async (req, res) => {
    const published = (req.body as { published?: unknown })?.published
    if (typeof published !== 'boolean') throw badRequest('“published” must be true or false')
    const rec = await model.update({ where: { id: String(req.params.id) }, data: { published } })
    await logActivity('publish', entity, `${published ? 'Published' : 'Unpublished'} ${entity.toLowerCase()} “${label(rec)}”`, rec.id)
    ok(res, rec)
  }))

  router.delete(`${path}/:id`, asyncHandler(async (req, res) => {
    const id = String(req.params.id)
    const existing = await model.findUnique({ where: { id } })
    if (!existing) throw notFound(`${entity} not found`)
    await model.delete({ where: { id } })
    await cleanupRemovedFiles(existing)
    await logActivity('delete', entity, `Deleted ${entity.toLowerCase()} “${label(existing)}”`, id)
    ok(res, { deleted: true })
  }))
}
