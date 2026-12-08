import { API_BASE, apiConfigured } from '../api/client'

/**
 * Anonymous visitor identity + visit / feedback reporting. Nothing personal is collected: only a random id
 * (kept in localStorage, with a cookie fallback) is sent. The server stores a hash of it.
 */
const ID_KEY = 'pf_vid', COOKIE = 'pf_vid', SESSION_KEY = 'pf_visit_sent', FEEDBACK_KEY = 'pf_feedback_at', NO_TRACK_KEY = 'pf_no_track'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DAY_MS = 24 * 60 * 60 * 1000

const safe = <T,>(fn: () => T, fallback: T): T => { try { return fn() } catch { return fallback } }
function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(b); else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256)
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}
const readCookie = () => safe(() => document.cookie.split('; ').find((c) => c.startsWith(`${COOKIE}=`))?.split('=')[1] ?? null, null)
let memoryId: string | null = null

/** Returns the stable anonymous id for this browser (created on first use). Works even if storage is blocked. */
export function getVisitorId(): string {
  const stored = safe(() => localStorage.getItem(ID_KEY), null) ?? readCookie() ?? memoryId
  if (stored && UUID.test(stored)) return stored
  const id = newId(); memoryId = id
  safe(() => localStorage.setItem(ID_KEY, id), undefined)
  safe(() => { document.cookie = `${COOKIE}=${id}; max-age=${60 * 60 * 24 * 365}; path=/; SameSite=Lax` }, undefined)
  return id
}

/** True in browsers where the site owner has signed in to the admin: their own visits are not counted. */
export const trackingDisabled = () => safe(() => localStorage.getItem(NO_TRACK_KEY) === '1', false)
export const disableOwnTracking = () => safe(() => localStorage.setItem(NO_TRACK_KEY, '1'), undefined)

/** Reports one visit per browsing session. Refreshes and in-site navigation never re-send; the server also ignores repeats within 30 minutes. */
export async function trackVisit(): Promise<void> {
  if (!apiConfigured || trackingDisabled()) return
  if (safe(() => sessionStorage.getItem(SESSION_KEY), null)) return
  safe(() => sessionStorage.setItem(SESSION_KEY, '1'), undefined) // set first so React StrictMode / quick remounts cannot double-send
  try {
    const res = await fetch(`${API_BASE}/api/public/analytics/visit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visitorId: getVisitorId() }), credentials: 'omit', keepalive: true })
    if (!res.ok) safe(() => sessionStorage.removeItem(SESSION_KEY), undefined) // try again on the next page load
  } catch { safe(() => sessionStorage.removeItem(SESSION_KEY), undefined) }
}

/** True if this browser already answered the exit question in the last 24 hours (so it is not asked again). */
export const feedbackRecentlyGiven = () => safe(() => { const t = Number(localStorage.getItem(FEEDBACK_KEY)); return Number.isFinite(t) && t > 0 && Date.now() - t < DAY_MS }, false)
const markFeedbackGiven = () => safe(() => localStorage.setItem(FEEDBACK_KEY, String(Date.now())), undefined)

export class FeedbackError extends Error {}

/** Sends the visitor's answer. keepalive lets the request finish even while the page is being left. */
export async function sendFeedback(response: 'YES' | 'NO', message?: string, { timeoutMs = 10000 }: { timeoutMs?: number } = {}): Promise<void> {
  if (!apiConfigured) throw new FeedbackError('Feedback is unavailable right now.')
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), timeoutMs)
  try {
    const res = await fetch(`${API_BASE}/api/public/feedback`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', keepalive: true, signal: ctl.signal,
      body: JSON.stringify({ visitorId: getVisitorId(), response, ...(response === 'NO' ? { message } : {}) }),
    })
    if (!res.ok) {
      let msg = 'Your feedback could not be sent. Please try again.'
      try { const j = await res.json(); if (j?.error?.message) msg = String(j.error.message) } catch { /* keep default */ }
      throw new FeedbackError(msg)
    }
    markFeedbackGiven()
  } catch (e) {
    if (e instanceof FeedbackError) throw e
    throw new FeedbackError((e as Error).name === 'AbortError' ? 'The server took too long to respond. Please try again.' : 'Cannot reach the server. Please check your connection and try again.')
  } finally { clearTimeout(timer) }
}
