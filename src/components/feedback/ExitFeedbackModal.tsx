import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import { Loader2, Send, ThumbsDown, ThumbsUp } from 'lucide-react'
import { FeedbackError, feedbackRecentlyGiven, sendFeedback } from '../../lib/analytics'
import { dismiss, exitAfterAnswer, getSnapshot, setCanPrompt, setEnabled, showForm, subscribe } from '../../lib/exitGuard'

const MAX = 1000, MIN = 3

/** "Did you like my portfolio?" popup shown when the visitor tries to leave with Back / back-swipe. See lib/exitGuard.ts for the history logic. */
export default function ExitFeedbackModal() {
  const { stage } = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  const { pathname } = useLocation()
  const [text, setText] = useState(''); const [busy, setBusy] = useState<'YES' | 'NO' | null>(null); const [error, setError] = useState('')
  const area = useRef<HTMLTextAreaElement>(null); const panel = useRef<HTMLDivElement>(null)

  useEffect(() => { setEnabled(!pathname.startsWith('/admin')) }, [pathname])
  useEffect(() => { setCanPrompt(() => !feedbackRecentlyGiven()) }, [])
  useEffect(() => { if (stage === 'closed') { setError(''); setBusy(null) } }, [stage])
  useEffect(() => { if (stage === 'form') area.current?.focus(); else if (stage === 'question') panel.current?.focus() }, [stage])
  useEffect(() => {
    if (stage === 'closed') return
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') dismiss() }
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey) }
  }, [stage])

  const yes = async () => {
    setBusy('YES'); setError('')
    try { await sendFeedback('YES', undefined, { timeoutMs: 800 }) } catch { /* the visitor chose to leave: never block them on a slow network */ }
    exitAfterAnswer()
  }
  const send = async () => {
    const v = text.trim()
    if (v.length < MIN) { setError('Please write a few words so I know what to improve.'); area.current?.focus(); return }
    setBusy('NO'); setError('')
    try { await sendFeedback('NO', v); exitAfterAnswer() }
    catch (e) { setError(e instanceof FeedbackError ? e.message : 'Your feedback could not be sent. Please try again.'); setBusy(null) }
  }

  const btn = 'inline-flex min-h-[3.25rem] flex-1 items-center justify-center gap-3 px-6 py-3 text-sm font-semibold uppercase tracking-[0.25em] transition disabled:cursor-not-allowed disabled:opacity-60'
  return createPortal(
    // Entrance animation only: the popup unmounts the instant it closes, so a stalled exit animation can never leave an overlay blocking the page.
    <>
      {stage !== 'closed' && (
        <motion.div key="exit-feedback" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[120] flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="exit-feedback-title">
          <motion.div ref={panel} tabIndex={-1} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.35, ease: 'easeOut' }}
            className="relative max-h-[100dvh] w-full overflow-y-auto border border-white/15 bg-charcoal px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8 shadow-2xl outline-none sm:max-w-lg sm:p-10">
            <span aria-hidden="true" className="absolute left-0 top-0 h-12 w-[3px] bg-crimson" />
            <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-crimson/20 blur-3xl" />
            {stage === 'question' ? (
              <div className="relative">
                <p className="text-[11px] uppercase tracking-[0.3em] text-crimson-text">Before you go</p>
                <h2 id="exit-feedback-title" className="mt-3 font-display text-4xl font-bold leading-tight tracking-wide sm:text-5xl">Did you like my portfolio?</h2>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <button type="button" onClick={() => void yes()} disabled={busy !== null} className={`${btn} bg-crimson text-white hover:bg-[#c02524]`}>
                    {busy === 'YES' ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <ThumbsUp size={18} aria-hidden="true" />}Yes
                  </button>
                  <button type="button" onClick={showForm} disabled={busy !== null} className={`${btn} border border-white/30 hover:border-white hover:bg-white hover:text-charcoal`}>
                    <ThumbsDown size={18} aria-hidden="true" />No
                  </button>
                </div>
              </div>
            ) : (
              <form className="relative" onSubmit={(e) => { e.preventDefault(); void send() }} noValidate>
                <p className="text-[11px] uppercase tracking-[0.3em] text-crimson-text">Help me improve</p>
                <h2 id="exit-feedback-title" className="mt-3 font-display text-2xl font-bold leading-snug sm:text-3xl">Please tell me why you didn’t like my portfolio. Your feedback will help me improve it.</h2>
                <label htmlFor="exit-feedback-text" className="sr-only">Your feedback</label>
                <textarea id="exit-feedback-text" ref={area} value={text} onChange={(e) => { setText(e.target.value.slice(0, MAX)); if (error) setError('') }} rows={5} maxLength={MAX} disabled={busy !== null}
                  placeholder="What could be better?" aria-invalid={!!error} aria-describedby="exit-feedback-help"
                  className="mt-6 block w-full resize-none border border-white/20 bg-forest/70 px-4 py-3 text-base leading-relaxed text-white placeholder:text-muted focus:border-crimson focus:outline-none disabled:opacity-60" />
                <div id="exit-feedback-help" className="mt-2 flex items-start justify-between gap-4 text-xs">
                  <p role="alert" className="min-h-[1rem] text-[#ff8a89]">{error}</p>
                  <span className="shrink-0 text-muted" aria-hidden="true">{text.length}/{MAX}</span>
                </div>
                <button type="submit" disabled={busy !== null} className={`${btn} mt-5 w-full bg-crimson text-white hover:bg-[#c02524]`}>
                  {busy === 'NO' ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}{busy === 'NO' ? 'Sending…' : 'Send'}
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </>,
    document.body,
  )
}
