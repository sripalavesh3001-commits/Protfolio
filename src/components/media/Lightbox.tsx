import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react'
import { optimizeImage } from '../../lib/images'

export interface LightboxItem { src: string; alt: string; caption?: string | null }
interface Props { items: LightboxItem[]; index: number; onIndex: (i: number) => void; onClose: () => void }

/** Full-screen image viewer: Esc / backdrop / close button to dismiss, arrows or swipe-buttons for next/previous, click or button to zoom to full size. */
export default function Lightbox({ items, index, onIndex, onClose }: Props) {
  const [zoom, setZoom] = useState(false)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const item = items[index]
  const many = items.length > 1
  const go = useCallback((d: 1 | -1) => { setZoom(false); onIndex((index + d + items.length) % items.length) }, [index, items.length, onIndex])

  useEffect(() => { setZoom(false) }, [index])
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden'
    closeBtn.current?.focus()
    return () => { document.body.style.overflow = prev; opener?.focus?.() }
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (many && e.key === 'ArrowRight') go(1)
      else if (many && e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, many, onClose])

  if (!item) return null
  const btn = 'grid h-11 w-11 place-items-center border border-white/30 bg-charcoal text-white transition hover:border-crimson'
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={item.alt || 'Image viewer'} className="fixed inset-0 z-[100] flex flex-col bg-black/95">
      <div className="flex items-center justify-between gap-3 p-3 sm:p-4">
        <p className="text-xs text-soft" aria-live="polite">{many ? `${index + 1} / ${items.length}` : ''}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setZoom((z) => !z)} aria-label={zoom ? 'Fit to screen' : 'Zoom to full size'} className={btn}>{zoom ? <ZoomOut size={18} /> : <ZoomIn size={18} />}</button>
          <button ref={closeBtn} type="button" onClick={onClose} aria-label="Close image viewer" className={btn}><X size={20} /></button>
        </div>
      </div>
      <div className={`relative min-h-0 flex-1 ${zoom ? 'overflow-auto' : 'overflow-hidden'}`} onClick={() => { if (!zoom) onClose() }}>
        <div className={zoom ? 'grid min-h-full min-w-full place-items-center p-2' : 'grid h-full w-full place-items-center p-2 sm:p-6'}>
          <img key={item.src} src={zoom ? item.src : optimizeImage(item.src, 1800)} alt={item.alt} decoding="async"
            onClick={(e) => { e.stopPropagation(); setZoom((z) => !z) }}
            className={zoom ? 'max-w-none cursor-zoom-out' : 'max-h-full max-w-full cursor-zoom-in object-contain'} />
        </div>
        {many && !zoom && (<>
          <button type="button" onClick={(e) => { e.stopPropagation(); go(-1) }} aria-label="Previous image" className={`${btn} absolute left-2 top-1/2 -translate-y-1/2 sm:left-4`}><ChevronLeft size={22} /></button>
          <button type="button" onClick={(e) => { e.stopPropagation(); go(1) }} aria-label="Next image" className={`${btn} absolute right-2 top-1/2 -translate-y-1/2 sm:right-4`}><ChevronRight size={22} /></button>
        </>)}
      </div>
      {item.caption && <p className="px-4 py-3 text-center text-sm text-soft">{item.caption}</p>}
    </div>,
    document.body,
  )
}
