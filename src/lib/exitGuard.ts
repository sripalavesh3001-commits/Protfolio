/**
 * Exit guard: shows the feedback popup when a visitor presses the phone's Back button / swipes back to leave the site.
 *
 * History layout once armed (E = the page the visitor landed on, S = a copy of it pushed on top):
 *
 *     [ previous site ] [ E "base" ] [ S "guard" ]  ← visitor is here; the React router lives on S and above
 *
 *  1. Back from S lands on E  → popstate with state.__exit === 'base'. We swallow it (the router never sees it),
 *     open the popup and call history.forward() to return to S. No new history entry is created → no loop.
 *  2. Back pressed AGAIN while the popup is open (E again) → we leave: history.back() to the previous site.
 *  3. YES → answer sent, then history.go(-2) (S → past E → previous site).
 *  4. NO  → textbox opens; SEND → saved, then history.go(-2). Back while the textbox is open also leaves.
 *  If there is no previous page (site opened in a fresh tab) the browser cannot leave; after a short wait we re-arm
 *  instead of leaving the visitor stuck on a dead-end entry.
 *
 * Mobile browsers ignore history entries a page adds without a user gesture, so arming happens on the first tap / key press.
 * The router's own entries (idx > 0) are never touched: in-site Back navigation behaves exactly as before.
 */
export type ExitStage = 'closed' | 'question' | 'form'
export interface ExitState { stage: ExitStage }

type HState = { __exit?: 'base' | 'guard'; idx?: number } & Record<string, unknown>
const hs = (): HState => (window.history.state ?? {}) as HState

let state: ExitState = { stage: 'closed' }
const listeners = new Set<() => void>()
const set = (s: ExitStage) => { if (state.stage === s) return; state = { stage: s }; listeners.forEach((l) => l()) }
export const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const getSnapshot = () => state

let installed = false
let armed = false
let enabled = true // switched off on /admin pages
let leaving = false // true while we are intentionally navigating away; popstate events are then left alone
let restoring = false // true while history.forward() returns us to the guard entry
let canPrompt: () => boolean = () => true
let leaveTimer: number | undefined
let restoreTimer: number | undefined
/** history.forward() normally answers with a popstate within milliseconds; never leave the flag stuck if it does not. */
function restoreGuard() { restoring = true; window.clearTimeout(restoreTimer); restoreTimer = window.setTimeout(() => { restoring = false }, 800); window.history.forward() }

/** Pages where the popup must never appear (e.g. the admin area) are reported by the React side. */
export const setEnabled = (v: boolean) => { enabled = v }
/** Lets the app decide whether to ask (e.g. not again within 24 hours of an answer). */
export const setCanPrompt = (fn: () => boolean) => { canPrompt = fn }

function arm() {
  if (armed || !enabled) return
  const cur = hs()
  if (cur.__exit === 'guard') { armed = true; return } // page was reloaded while guarded
  if (typeof cur.idx === 'number' && cur.idx > 0) return // visitor is already deep inside the site: only guard the landing entry
  try {
    window.history.replaceState({ ...cur, __exit: 'base' }, '')
    window.history.pushState({ ...cur, __exit: 'guard' }, '', window.location.href)
    armed = true
  } catch { /* history API unavailable: the feedback popup is simply not offered */ }
}

/** Attempts to leave. If the browser stays on this page (nothing to go back to) the guard is restored. */
function leave(steps: number) {
  leaving = true; set('closed')
  window.history.go(-steps)
  window.clearTimeout(leaveTimer)
  leaveTimer = window.setTimeout(() => { // still here → there was nowhere to go
    leaving = false
    if (hs().__exit === 'base') restoreGuard()
  }, 700)
}

/** Leave after the visitor answered (we are on the guard entry; E and then the previous site are below it). */
export const exitAfterAnswer = () => leave(hs().__exit === 'guard' ? 2 : 1)
/** Hide the popup but stay on the site (Esc key). */
export const dismiss = () => set('closed')
export const showForm = () => set('form')

function onPopState(e: PopStateEvent) {
  const s = (e.state ?? {}) as HState
  if (restoring) { restoring = false; if (s.__exit === 'guard') { e.stopImmediatePropagation(); return } }
  if (leaving) { if (s.__exit === 'base' || s.__exit === 'guard') e.stopImmediatePropagation(); return }
  if (s.__exit !== 'base') return // normal in-site navigation: let the router handle it
  e.stopImmediatePropagation() // the router must never see the landing entry
  if (state.stage !== 'closed') { leave(1); return } // Back pressed again while the popup is open → allow leaving
  if (!enabled || !canPrompt()) { leave(1); return } // nothing to ask: just leave
  set('question')
  restoreGuard() // back onto the guard entry; no new entry is pushed
}

/** Call once, before React renders (so this listener runs before the router's). */
export function installExitGuard() {
  if (installed || typeof window === 'undefined') return
  installed = true
  window.addEventListener('popstate', onPopState)
  // First real user gesture arms the guard (browsers ignore history entries added without one). Capture phase = before any click handler navigates.
  const events = ['pointerdown', 'pointerup', 'touchend', 'mousedown', 'keydown', 'click'] as const
  const onGesture = () => { events.forEach((n) => window.removeEventListener(n, onGesture, true)); arm() }
  events.forEach((n) => window.addEventListener(n, onGesture, { capture: true, passive: true }))
  if (hs().__exit === 'guard') armed = true
}
