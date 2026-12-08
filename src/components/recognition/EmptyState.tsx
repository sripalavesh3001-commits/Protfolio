import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export default function EmptyState({ Icon, title, text, children }: { Icon: LucideIcon; title: string; text: string; children?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center border border-dashed border-white/20 px-6 py-12 text-center">
      <span className="grid h-14 w-14 place-items-center border border-crimson/50"><Icon size={26} className="text-crimson-text" aria-hidden="true" /></span>
      <h3 className="mt-5 font-display text-2xl font-bold uppercase tracking-wide">{title}</h3>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-soft">{text}</p>
      {children}
    </div>
  )
}
