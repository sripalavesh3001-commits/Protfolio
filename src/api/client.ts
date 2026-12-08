export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string, public details?: { path: string; message: string }[]) { super(message) }
}

const raw = String(import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/$/, '')
/** Backend base URL. In development it defaults to the local API; in production set VITE_API_BASE_URL. */
export const API_BASE = raw || (import.meta.env.DEV ? 'http://localhost:4000' : '')
export const apiConfigured = API_BASE !== ''

let csrfToken = ''
export const setCsrfToken = (t: string) => { csrfToken = t }

interface Options { body?: unknown; form?: FormData; admin?: boolean; signal?: AbortSignal }

/** Calls the REST API and unwraps the { ok, data } envelope. Admin calls send the HttpOnly cookie + CSRF header. */
export async function request<T>(method: string, path: string, { body, form, admin = false, signal }: Options = {}): Promise<T> {
  if (!apiConfigured) throw new ApiError(0, 'The API address is not configured (VITE_API_BASE_URL).', 'NO_API')
  const headers: Record<string, string> = {}
  if (admin && method !== 'GET' && csrfToken) headers['X-CSRF-Token'] = csrfToken
  let payload: BodyInit | undefined
  if (form) payload = form
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body) }
  let res: Response
  try { res = await fetch(API_BASE + path, { method, headers, body: payload, credentials: admin ? 'include' : 'omit', signal }) }
  catch (e) { if ((e as Error).name === 'AbortError') throw e; throw new ApiError(0, 'Cannot reach the server. Please check your connection and try again.', 'NETWORK') }
  let json: { ok?: boolean; data?: T; error?: { message?: string; code?: string; details?: { path: string; message: string }[] } } | null = null
  try { json = await res.json() } catch { /* non-JSON response */ }
  if (!res.ok || !json || json.ok === false) throw new ApiError(res.status, json?.error?.message ?? `Request failed (${res.status})`, json?.error?.code, json?.error?.details)
  return json.data as T
}
export const getCsrfToken = () => csrfToken
