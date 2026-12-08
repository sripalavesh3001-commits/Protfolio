import { ApiError, API_BASE, getCsrfToken, request } from '../api/client'
import { clearContentCache } from '../api/useResource'

/** Admin API wrapper: cookie + CSRF header on every call; a 401 signs the user out; edits refresh public data caches. */
async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  try {
    const data = await request<T>(method, `/api/admin${path}`, { body, admin: true })
    if (method !== 'GET') clearContentCache()
    return data
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) window.dispatchEvent(new Event('admin:unauthorized'))
    throw e
  }
}
export const adminApi = {
  get: <T,>(p: string) => call<T>('GET', p),
  post: <T,>(p: string, b?: unknown) => call<T>('POST', p, b ?? {}),
  put: <T,>(p: string, b: unknown) => call<T>('PUT', p, b),
  patch: <T,>(p: string, b: unknown) => call<T>('PATCH', p, b),
  del: <T,>(p: string) => call<T>('DELETE', p),
}

export interface UploadedAsset { id: string; url: string; resourceType: string; mimeType: string; originalName: string; bytes: number }

/** Uploads through the server (never directly to Cloudinary), reporting progress. */
export function uploadFile(file: File, o: { category: 'image' | 'document' | 'resume'; folder: string; onProgress?: (pct: number) => void }): Promise<UploadedAsset> {
  return new Promise((resolve, reject) => {
    const form = new FormData()
    form.append('category', o.category); form.append('folder', o.folder); form.append('file', file)
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${API_BASE}/api/admin/uploads`)
    xhr.withCredentials = true
    xhr.setRequestHeader('X-CSRF-Token', getCsrfToken())
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) o.onProgress?.(Math.round((e.loaded / e.total) * 100)) }
    xhr.onerror = () => reject(new ApiError(0, 'Upload failed: cannot reach the server.'))
    xhr.onload = () => {
      let json: { ok?: boolean; data?: UploadedAsset; error?: { message?: string } } = {}
      try { json = JSON.parse(xhr.responseText) } catch { /* ignore */ }
      if (xhr.status === 401) window.dispatchEvent(new Event('admin:unauthorized'))
      if (xhr.status >= 200 && xhr.status < 300 && json.ok && json.data) { clearContentCache(); resolve(json.data) }
      else reject(new ApiError(xhr.status, json.error?.message ?? 'Upload failed.'))
    }
    xhr.send(form)
  })
}
