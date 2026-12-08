import { useState } from 'react'
import { Maximize2 } from 'lucide-react'
import OptImg from '../OptImg'
import Lightbox, { type LightboxItem } from './Lightbox'

/** Responsive grid of uniform thumbnails (consistent 4:3 ratio); each opens the shared lightbox at that image. */
export default function ImageGallery({ items, cols = 'sm:grid-cols-2 lg:grid-cols-3' }: { items: LightboxItem[]; cols?: string }) {
  const [open, setOpen] = useState<number | null>(null)
  if (!items.length) return null
  return (
    <>
      <ul className={`grid grid-cols-1 gap-4 ${cols}`}>
        {items.map((it, i) => (
          <li key={`${it.src}-${i}`}>
            <figure>
              <button type="button" onClick={() => setOpen(i)} aria-label={`View larger: ${it.alt || `image ${i + 1}`}`} className="group relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden border border-white/10 bg-forest text-left transition-colors hover:border-crimson/60">
                <OptImg src={it.src} alt={it.alt} sizes="(min-width:1024px) 360px, (min-width:640px) 50vw, 100vw" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute bottom-2 right-2 grid h-8 w-8 place-items-center bg-charcoal/90 opacity-100 backdrop-blur transition sm:opacity-0 sm:group-hover:opacity-100"><Maximize2 size={14} aria-hidden="true" /></span>
              </button>
              {it.caption && <figcaption className="mt-2 text-xs text-muted">{it.caption}</figcaption>}
            </figure>
          </li>
        ))}
      </ul>
      {open !== null && <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}
