import { useState } from 'react'
import { Maximize2 } from 'lucide-react'
import OptImg from '../OptImg'
import Lightbox from '../media/Lightbox'

interface Props { src: string; alt: string; caption?: string; className?: string }

/** Image that opens in the shared lightbox (zoom, Esc, backdrop click or the close button to dismiss). */
export default function ZoomableImage({ src, alt, caption, className = '' }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <figure>
      <button type="button" onClick={() => setOpen(true)} aria-label={`View larger: ${alt}`} className="group relative block w-full cursor-zoom-in text-left">
        <OptImg src={src} alt={alt} widths={[640, 1200, 1800]} sizes="(min-width:1024px) 720px, 100vw" className={`w-full border border-white/10 ${className}`} />
        <span className="absolute bottom-3 right-3 inline-flex items-center gap-2 bg-charcoal/90 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] opacity-100 backdrop-blur transition sm:opacity-0 sm:group-hover:opacity-100">
          <Maximize2 size={14} aria-hidden="true" />View larger
        </span>
      </button>
      {caption && <figcaption className="mt-2 text-xs text-muted">{caption}</figcaption>}
      {open && <Lightbox items={[{ src, alt, caption }]} index={0} onIndex={() => undefined} onClose={() => setOpen(false)} />}
    </figure>
  )
}
