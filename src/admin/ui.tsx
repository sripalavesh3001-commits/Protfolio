import { createContext, useCallback, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-react'

export const inputCls = 'w-full border border-white/15 bg-charcoal/60 px-3 py-2.5 text-sm text-white placeholder:text-muted transition focus:border-crimson focus:outline-none disabled:opacity-50'
export const labelCls = 'mb-1.5 block text-[10px] uppercase tracking-[0.2em] text-soft'

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger'; busy?: boolean }
export function Button({ variant = 'ghost', busy, className = '', children, disabled, ...p }: BtnProps) {
  const v = { primary: 'bg-crimson hover:bg-[#c02524] text-white', ghost: 'border border-white/25 hover:border-white hover:bg-white hover:text-charcoal', danger: 'border border-crimson/60 text-[#ff8a89] hover:bg-crimson hover:text-white' }[variant]
  return (
    <button type="button" {...p} disabled={disabled || busy} className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] transition disabled:cursor-not-allowed disabled:opacity-50 ${v} ${className}`}>
      {busy && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}{children}
    </button>
  )
}

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={`border border-white/10 bg-forest/70 ${className}`}>{children}</div>
export const Badge = ({ children, tone = 'grey' }: { children: ReactNode; tone?: 'grey' | 'red' | 'green' }) => (
  <span className={`inline-block border px-2 py-0.5 text-[10px] uppercase tracking-[0.15em] ${tone === 'red' ? 'border-crimson/60 text-[#ff8a89]' : tone === 'green' ? 'border-green-500/50 text-green-400' : 'border-white/20 text-soft'}`}>{children}</span>
)
export const Spin = ({ label = 'Loading…' }: { label?: string }) => <div role="status" className="flex items-center justify-center gap-3 py-12 text-sm text-soft"><Loader2 size={18} className="animate-spin text-crimson-text" />{label}</div>
export const ErrorBox = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <div role="alert" className="flex flex-col items-center gap-3 border border-crimson/40 bg-crimson/10 px-6 py-8 text-center"><AlertTriangle className="text-crimson-text" size={20} /><p className="text-sm">{message}</p>{onRetry && <Button onClick={onRetry}>Try again</Button>}</div>
)
export const Empty = ({ children }: { children: ReactNode }) => <div className="border border-dashed border-white/20 px-6 py-12 text-center text-sm text-muted">{children}</div>

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  // Keep the latest onClose in a ref. Callers pass a new inline function on every render (i.e. on every keystroke in a form),
  // so depending on it would re-run the effect below and steal focus back to the dialog while the admin is typing.
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const root = ref.current
    const opener = document.activeElement as HTMLElement | null
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden'
    root?.focus({ preventScroll: true }) // once, on open only
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); return }
      if (e.key !== 'Tab' || !root || e.defaultPrevented) return
      // Only the Tab key is handled here. Ordinary typing never reaches this code path.
      const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement)
      if (!items.length) { e.preventDefault(); root.focus(); return }
      const first = items[0], last = items[items.length - 1], active = document.activeElement
      // Wrap focus inside the dialog; in every other case leave the browser's native Tab / Shift+Tab order alone.
      if (e.shiftKey && (active === first || active === root || !root.contains(active))) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && (active === last || !root.contains(active))) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; if (opener && document.contains(opener)) opener.focus({ preventScroll: true }) }
  }, [])
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div ref={ref} tabIndex={-1} className={`flex max-h-[100dvh] w-full flex-col border border-white/15 bg-charcoal shadow-2xl outline-none sm:max-h-[92vh] ${wide ? 'sm:max-w-4xl' : 'sm:max-w-md'}`}>
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4"><h2 className="font-display text-2xl font-semibold uppercase tracking-wide">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 text-soft hover:text-white"><X size={20} /></button></div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-3 border-t border-white/10 px-5 py-4">{footer}</div>}
      </div>
    </div>
  )
}

interface Toast { id: number; tone: 'ok' | 'err'; text: string }
const ToastCtx = createContext<(tone: 'ok' | 'err', text: string) => void>(() => undefined)
export const useToast = () => useContext(ToastCtx)
const ConfirmCtx = createContext<(o: { title: string; message: string; confirm?: string }) => Promise<boolean>>(async () => false)
export const useConfirm = () => useContext(ConfirmCtx)

export function UiProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [dialog, setDialog] = useState<{ title: string; message: string; confirm?: string; resolve: (v: boolean) => void } | null>(null)
  const push = useCallback((tone: 'ok' | 'err', text: string) => {
    const id = Date.now() + Math.random(); setToasts((t) => [...t, { id, tone, text }])
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500)
  }, [])
  const confirm = useCallback((o: { title: string; message: string; confirm?: string }) => new Promise<boolean>((resolve) => setDialog({ ...o, resolve })), [])
  const close = (v: boolean) => { dialog?.resolve(v); setDialog(null) }
  return (
    <ToastCtx.Provider value={push}><ConfirmCtx.Provider value={confirm}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[90] flex max-w-sm flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className={`pointer-events-auto flex items-start gap-3 border px-4 py-3 text-sm shadow-xl ${t.tone === 'ok' ? 'border-green-500/40 bg-forest' : 'border-crimson/60 bg-charcoal'}`}>
            {t.tone === 'ok' ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-green-500" /> : <AlertTriangle size={18} className="mt-0.5 shrink-0 text-crimson-text" />}{t.text}
          </div>
        ))}
      </div>
      {dialog && (
        <Modal title={dialog.title} onClose={() => close(false)} footer={<><Button onClick={() => close(false)}>Cancel</Button><Button variant="danger" onClick={() => close(true)}>{dialog.confirm ?? 'Delete'}</Button></>}>
          <p className="text-sm text-soft">{dialog.message}</p>
        </Modal>
      )}
    </ConfirmCtx.Provider></ToastCtx.Provider>
  )
}
