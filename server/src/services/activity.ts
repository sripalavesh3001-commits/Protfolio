import { prisma } from '../db'

export async function logActivity(action: 'create' | 'update' | 'delete' | 'publish' | 'upload' | 'login' | 'settings', entity: string, summary: string, entityId?: string) {
  try { await prisma.activityLog.create({ data: { action, entity, summary: summary.slice(0, 300), entityId } }) } catch (e) { console.error('[activity] log failed:', (e as Error).message) }
}
