import type { StorageProvider } from './index'

/** Test-only driver (blocked in production by env.ts). Keeps files in memory and serves them from /__test-files. */
export const memoryFiles = new Map<string, { buffer: Buffer; mimeType: string }>()
export const removedPublicIds: string[] = []
let base = ''
export const setMemoryBase = (b: string) => { base = b }

export const memoryProvider: StorageProvider = {
  async upload({ buffer, publicId, folder, mimeType }) {
    const id = `${folder}/${publicId}`
    memoryFiles.set(id, { buffer, mimeType })
    return { url: `${base}/__test-files/${id}`, publicId: id, bytes: buffer.length, format: mimeType.split('/')[1] }
  },
  async remove(publicId) { memoryFiles.delete(publicId); removedPublicIds.push(publicId) },
}
