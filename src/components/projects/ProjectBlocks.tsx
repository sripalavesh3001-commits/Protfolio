import type { ProjectBlock } from '../../data/projects'
import OptImg from '../OptImg'
import Reveal from '../Reveal'

export default function ProjectBlockView({ block }: { block: ProjectBlock }) {
  switch (block.type) {
    case 'paragraph':
      return <Reveal amount={0.1} y={18}><p className="text-sm leading-relaxed text-soft sm:text-base">{block.text}</p></Reveal>
    case 'note':
      return <Reveal amount={0.1} y={18}><p className="border-l-2 border-crimson bg-crimson/10 px-4 py-3 text-sm text-white/90">{block.text}</p></Reveal>
    case 'list':
      return (
        <Reveal amount={0.1} y={18}>
          <ul className="space-y-3">
            {block.items.map((t) => (
              <li key={t} className="flex gap-3 text-sm leading-relaxed text-soft sm:text-base">
                <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 bg-crimson" />{t}
              </li>
            ))}
          </ul>
        </Reveal>
      )
    case 'steps':
      return (
        <ol className="relative space-y-6">
          <span aria-hidden="true" className="absolute bottom-3 left-5 top-3 w-px bg-white/10" />
          {block.items.map((s, i) => (
            <li key={s.title} className="relative pl-16">
              <Reveal amount={0.1} y={18} delay={0.04}>
                <span className="absolute left-0 top-0 grid h-10 w-10 place-items-center rounded-full border-2 border-crimson bg-charcoal font-display text-sm font-bold">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="font-display text-xl font-semibold uppercase tracking-wide sm:text-2xl">{s.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-soft sm:text-base">{s.text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      )
    case 'cards':
      return (
        <Reveal amount={0.05} y={18}>
          <ul className="grid gap-4 sm:grid-cols-2">
            {block.items.map((c) => (
              <li key={c.title} className="group relative border border-white/10 bg-white/[0.03] p-5 transition-colors hover:border-crimson/60 hover:bg-forest/70">
                <span aria-hidden="true" className="absolute left-0 top-0 h-6 w-px bg-crimson transition-all duration-500 group-hover:h-full" />
                <h3 className="text-sm font-semibold">{c.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-soft">{c.text}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      )
    case 'equations':
      return (
        <Reveal amount={0.05} y={18}>
          <ul className="grid gap-4 sm:grid-cols-2">
            {block.items.map((e) => (
              <li key={e.label} className="border border-white/10 bg-forest/70 p-5">
                <p className="text-[10px] uppercase tracking-[0.25em] text-crimson-text">{e.label}</p>
                <p className="mt-3 break-words font-display text-xl font-semibold tracking-wide sm:text-2xl">{e.formula}</p>
                {e.note && <p className="mt-3 text-xs leading-relaxed text-soft sm:text-sm">{e.note}</p>}
              </li>
            ))}
          </ul>
        </Reveal>
      )
    case 'table':
      return (
        <Reveal amount={0.1} y={18}>
          <figure>
            <div className="overflow-x-auto border border-white/10">
              <table className="w-full min-w-[26rem] text-left text-sm">
                <thead className="bg-forest text-[10px] uppercase tracking-[0.25em] text-soft"><tr>{block.headers.map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
                <tbody>{block.rows.map((r) => <tr key={r[0]} className="border-t border-white/10">{r.map((c, i) => <td key={i} className={`px-4 py-3 ${i === 0 ? 'text-white' : 'text-soft'}`}>{c}</td>)}</tr>)}</tbody>
              </table>
            </div>
            {block.caption && <figcaption className="mt-2 text-xs text-muted">{block.caption}</figcaption>}
          </figure>
        </Reveal>
      )
    case 'image':
      return (
        <Reveal amount={0.1} y={18}>
          <figure><OptImg src={block.src} alt={block.alt} sizes="(min-width:1024px) 720px, 100vw" className="w-full border border-white/10" />
            {block.caption && <figcaption className="mt-2 text-xs text-muted">{block.caption}</figcaption>}</figure>
        </Reveal>
      )
  }
}
