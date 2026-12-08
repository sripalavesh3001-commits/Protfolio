import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, FileText, Plus, Trash2, Upload } from 'lucide-react'
import { uploadFile } from './api'
import { Button, inputCls, labelCls } from './ui'

const isPdf = (u: string) => /\.pdf($|\?)/i.test(u)

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const IMAGE_MAX_MB = 5, DOC_MAX_MB = 10

interface UploaderProps { value?: string | null; onChange: (url: string | null) => void; category: 'image' | 'document' | 'resume'; folder: string; label?: string }
/** Uploads via the server with a progress bar, shows an image or PDF preview, supports replace and remove. Images: JPG, PNG, WEBP up to 5 MB. */
export function Uploader({ value, onChange, category, folder, label }: UploaderProps) {
  const input = useRef<HTMLInputElement>(null)
  const [pct, setPct] = useState<number | null>(null); const [err, setErr] = useState('')
  const [local, setLocal] = useState<string | null>(null) // instant preview of the chosen file while it uploads
  useEffect(() => () => { if (local) URL.revokeObjectURL(local) }, [local])
  const accept = category === 'image' ? 'image/png,image/jpeg,image/webp' : category === 'resume' ? 'application/pdf' : 'application/pdf,image/png,image/jpeg,image/webp'
  const allowed = category === 'image' ? 'JPG, JPEG, PNG or WEBP' : category === 'resume' ? 'PDF' : 'PDF, JPG, PNG or WEBP'
  const maxMb = category === 'image' ? IMAGE_MAX_MB : category === 'resume' ? 5 : DOC_MAX_MB
  const pick = async (f?: File) => {
    if (!f) return
    setErr('')
    const okType = category === 'image' ? IMAGE_TYPES.includes(f.type) : category === 'resume' ? f.type === 'application/pdf' : f.type === 'application/pdf' || IMAGE_TYPES.includes(f.type)
    if (!okType) { setErr(`“${f.name}” is not a supported file. Please choose a ${allowed} file.`); if (input.current) input.current.value = ''; return }
    if (f.size > maxMb * 1024 * 1024) { setErr(`“${f.name}” is ${(f.size / 1048576).toFixed(1)} MB. The limit is ${maxMb} MB. Please choose a smaller file.`); if (input.current) input.current.value = ''; return }
    setLocal(f.type.startsWith('image/') ? URL.createObjectURL(f) : null)
    setPct(0)
    try { const a = await uploadFile(f, { category, folder, onProgress: setPct }); onChange(a.url) }
    catch (e) { setErr((e as Error).message) } finally { setPct(null); setLocal(null); if (input.current) input.current.value = '' }
  }
  const shown = local ?? value
  return (
    <div>
      {label && <span className={labelCls}>{label}</span>}
      <div className="flex flex-wrap items-start gap-4">
        {shown && (!local && isPdf(shown)
          ? <a href={shown} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 border border-white/15 px-3 py-2 text-sm hover:border-crimson"><FileText size={18} className="text-crimson-text" />View uploaded PDF</a>
          : <a href={shown} target="_blank" rel="noopener noreferrer" tabIndex={-1} className={`relative block ${pct !== null ? 'opacity-60' : ''}`}><img src={shown} alt="Image preview" className="h-24 w-36 border border-white/15 object-cover" /></a>)}
        <div className="space-y-2">
          <input ref={input} type="file" accept={accept} className="sr-only" aria-label={label ?? 'Choose file'} onChange={(e) => void pick(e.target.files?.[0])} />
          <div className="flex gap-2">
            <Button onClick={() => input.current?.click()} busy={pct !== null}><Upload size={14} />{value ? 'Replace' : 'Upload'}</Button>
            {value && pct === null && <Button variant="danger" onClick={() => onChange(null)}><Trash2 size={14} />Remove</Button>}
          </div>
          <p className="text-[11px] text-muted">{allowed} · max {maxMb} MB</p>
          {pct !== null && <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-2 w-48 bg-white/10"><div className="h-full bg-crimson transition-all" style={{ width: `${pct}%` }} /></div>}
          {err && <p role="alert" className="max-w-xs text-xs text-[#ff8a89]">{err}</p>}
        </div>
      </div>
    </div>
  )
}

export function LinesEditor({ value, onChange, rows = 4, placeholder }: { value?: string[]; onChange: (v: string[]) => void; rows?: number; placeholder?: string }) {
  return <textarea rows={rows} className={inputCls} placeholder={placeholder ?? 'One item per line'} value={(value ?? []).join('\n')} onChange={(e) => onChange(e.target.value.split('\n'))} />
}

const move = <T,>(arr: T[], i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= arr.length) return arr; const c = [...arr]; [c[i], c[j]] = [c[j], c[i]]; return c }

export function RowCard({ children, onUp, onDown, onRemove }: { children: ReactNode; onUp?: () => void; onDown?: () => void; onRemove: () => void }) {
  return (
    <div className="border border-white/10 bg-white/[0.03] p-3">
      <div className="mb-2 flex justify-end gap-1">
        {onUp && <button type="button" onClick={onUp} aria-label="Move up" className="p-1 text-soft hover:text-white"><ArrowUp size={14} /></button>}
        {onDown && <button type="button" onClick={onDown} aria-label="Move down" className="p-1 text-soft hover:text-white"><ArrowDown size={14} /></button>}
        <button type="button" onClick={onRemove} aria-label="Remove" className="p-1 text-soft hover:text-[#ff8a89]"><Trash2 size={14} /></button>
      </div>{children}
    </div>
  )
}

type Img = { src: string; alt: string; caption?: string | null }
export function GalleryEditor({ value, onChange, folder }: { value?: Img[]; onChange: (v: Img[]) => void; folder: string }) {
  const items = value ?? []
  const set = (i: number, p: Partial<Img>) => onChange(items.map((x, k) => (k === i ? { ...x, ...p } : x)))
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <RowCard key={i} onUp={() => onChange(move(items, i, -1))} onDown={() => onChange(move(items, i, 1))} onRemove={() => onChange(items.filter((_, k) => k !== i))}>
          <Uploader value={it.src || null} onChange={(u) => set(i, { src: u ?? '' })} category="image" folder={folder} />
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <input className={inputCls} placeholder="Alt text (describe the image)" aria-label="Alt text" value={it.alt} onChange={(e) => set(i, { alt: e.target.value })} />
            <input className={inputCls} placeholder="Caption (optional)" aria-label="Caption" value={it.caption ?? ''} onChange={(e) => set(i, { caption: e.target.value })} />
          </div>
        </RowCard>
      ))}
      <Button onClick={() => onChange([...items, { src: '', alt: '', caption: '' }])}><Plus size={14} />Add image</Button>
    </div>
  )
}

type Doc = { title: string; url: string }
export function DocumentsEditor({ value, onChange, folder }: { value?: Doc[]; onChange: (v: Doc[]) => void; folder: string }) {
  const items = value ?? []
  const set = (i: number, p: Partial<Doc>) => onChange(items.map((x, k) => (k === i ? { ...x, ...p } : x)))
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <RowCard key={i} onRemove={() => onChange(items.filter((_, k) => k !== i))}>
          <input className={`${inputCls} mb-3`} placeholder="Document title" aria-label="Document title" value={it.title} onChange={(e) => set(i, { title: e.target.value })} />
          <Uploader value={it.url || null} onChange={(u) => set(i, { url: u ?? '' })} category="document" folder={folder} />
        </RowCard>
      ))}
      <Button onClick={() => onChange([...items, { title: '', url: '' }])}><Plus size={14} />Add document</Button>
    </div>
  )
}

export function FactsEditor({ value, onChange }: { value?: { label: string; value: string }[]; onChange: (v: { label: string; value: string }[]) => void }) {
  const items = value ?? []
  return (
    <div className="space-y-3">
      {items.map((f, i) => (
        <RowCard key={i} onRemove={() => onChange(items.filter((_, k) => k !== i))}>
          <div className="grid gap-3 sm:grid-cols-2">
            <input className={inputCls} placeholder="Label" aria-label="Label" value={f.label} onChange={(e) => onChange(items.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))} />
            <input className={inputCls} placeholder="Value" aria-label="Value" value={f.value} onChange={(e) => onChange(items.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)))} />
          </div>
        </RowCard>
      ))}
      {items.length < 8 && <Button onClick={() => onChange([...items, { label: '', value: '' }])}><Plus size={14} />Add fact</Button>}
    </div>
  )
}

export function TeamEditor({ value, onChange }: { value?: { name?: string | null; members?: string[]; note?: string | null } | null; onChange: (v: { name: string; members: string[]; note: string }) => void }) {
  const t = { name: value?.name ?? '', members: value?.members ?? [], note: value?.note ?? '' }
  return (
    <div className="space-y-3">
      <input className={inputCls} placeholder="Team name" aria-label="Team name" value={t.name} onChange={(e) => onChange({ ...t, name: e.target.value })} />
      <LinesEditor rows={3} value={t.members} onChange={(m) => onChange({ ...t, members: m })} placeholder="Team members: one per line" />
      <textarea rows={2} className={inputCls} placeholder="Team note (optional)" aria-label="Team note" value={t.note} onChange={(e) => onChange({ ...t, note: e.target.value })} />
    </div>
  )
}

// ---------- Project content blocks ----------
type Titled = { title: string; text: string }
type Block =
  | { type: 'paragraph' | 'note'; text: string } | { type: 'list'; items: string[] } | { type: 'steps' | 'cards'; items: Titled[] }
  | { type: 'equations'; items: { label: string; formula: string; note?: string | null }[] }
  | { type: 'table'; headers: string[]; rows: string[][]; caption?: string | null } | { type: 'image'; src: string; alt: string; caption?: string | null }
export interface Section { id: string; heading: string; blocks: Block[] }

const blockTypes: { value: Block['type']; label: string }[] = [
  { value: 'paragraph', label: 'Paragraph' }, { value: 'list', label: 'Bullet list' }, { value: 'steps', label: 'Process steps' }, { value: 'cards', label: 'Cards (equipment/materials)' },
  { value: 'equations', label: 'Equations / reactions' }, { value: 'table', label: 'Table' }, { value: 'note', label: 'Note / callout' }, { value: 'image', label: 'Image' },
]
const newBlock = (t: Block['type']): Block => {
  switch (t) {
    case 'paragraph': case 'note': return { type: t, text: '' }
    case 'list': return { type: 'list', items: [''] }
    case 'steps': case 'cards': return { type: t, items: [{ title: '', text: '' }] }
    case 'equations': return { type: 'equations', items: [{ label: '', formula: '', note: '' }] }
    case 'table': return { type: 'table', headers: ['Column 1', 'Column 2'], rows: [['', '']], caption: '' }
    case 'image': return { type: 'image', src: '', alt: '', caption: '' }
  }
}

function TitledRows({ items, onChange, titleKey = 'title', textKey = 'text', titlePh, textPh, extraKey }: { items: Record<string, string | null | undefined>[]; onChange: (v: never) => void; titleKey?: string; textKey?: string; titlePh: string; textPh: string; extraKey?: string }) {
  const set = (i: number, k: string, v: string) => (onChange as (v: unknown) => void)(items.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <RowCard key={i} onUp={() => (onChange as (v: unknown) => void)(move(items, i, -1))} onDown={() => (onChange as (v: unknown) => void)(move(items, i, 1))} onRemove={() => (onChange as (v: unknown) => void)(items.filter((_, j) => j !== i))}>
          <div className="grid gap-2 sm:grid-cols-2">
            <input className={inputCls} placeholder={titlePh} aria-label={titlePh} value={it[titleKey] ?? ''} onChange={(e) => set(i, titleKey, e.target.value)} />
            <input className={inputCls} placeholder={textPh} aria-label={textPh} value={it[textKey] ?? ''} onChange={(e) => set(i, textKey, e.target.value)} />
          </div>
          {extraKey && <input className={`${inputCls} mt-2`} placeholder="Note (optional)" aria-label="Note" value={it[extraKey] ?? ''} onChange={(e) => set(i, extraKey, e.target.value)} />}
        </RowCard>
      ))}
    </div>
  )
}

function BlockEditor({ block, onChange }: { block: Block; onChange: (b: Block) => void }) {
  switch (block.type) {
    case 'paragraph': case 'note': return <textarea rows={4} className={inputCls} aria-label={block.type} placeholder={block.type === 'note' ? 'Highlighted note' : 'Paragraph text'} value={block.text} onChange={(e) => onChange({ ...block, text: e.target.value })} />
    case 'list': return <LinesEditor rows={4} value={block.items} onChange={(items) => onChange({ ...block, items })} />
    case 'steps': case 'cards': return (<div className="space-y-2"><TitledRows items={block.items} onChange={((items: Titled[]) => onChange({ ...block, items })) as never} titlePh="Title" textPh="Description" />
      <Button onClick={() => onChange({ ...block, items: [...block.items, { title: '', text: '' }] })}><Plus size={14} />Add item</Button></div>)
    case 'equations': return (<div className="space-y-2"><TitledRows items={block.items} onChange={((items: typeof block.items) => onChange({ ...block, items })) as never} titleKey="label" textKey="formula" titlePh="Label" textPh="Formula (e.g. 2NH₃ + CO₂ ⇌ …)" extraKey="note" />
      <Button onClick={() => onChange({ ...block, items: [...block.items, { label: '', formula: '', note: '' }] })}><Plus size={14} />Add equation</Button></div>)
    case 'table': return (
      <div className="space-y-2">
        <input className={inputCls} aria-label="Table headers" placeholder="Headers separated by |" value={block.headers.join('|')} onChange={(e) => onChange({ ...block, headers: e.target.value.split('|') })} />
        <textarea rows={4} className={inputCls} aria-label="Table rows" placeholder="One row per line, cells separated by |" value={block.rows.map((r) => r.join('|')).join('\n')} onChange={(e) => onChange({ ...block, rows: e.target.value.split('\n').map((r) => r.split('|')) })} />
        <input className={inputCls} aria-label="Caption" placeholder="Caption (optional)" value={block.caption ?? ''} onChange={(e) => onChange({ ...block, caption: e.target.value })} />
      </div>)
    case 'image': return (
      <div className="space-y-2"><Uploader value={block.src || null} onChange={(u) => onChange({ ...block, src: u ?? '' })} category="image" folder="projects" />
        <input className={inputCls} aria-label="Alt text" placeholder="Alt text" value={block.alt} onChange={(e) => onChange({ ...block, alt: e.target.value })} />
        <input className={inputCls} aria-label="Caption" placeholder="Caption (optional)" value={block.caption ?? ''} onChange={(e) => onChange({ ...block, caption: e.target.value })} /></div>)
  }
}

export function BlocksEditor({ value, onChange }: { value?: Section[]; onChange: (v: Section[]) => void }) {
  const sections = value ?? []
  const setSection = (i: number, s: Section) => onChange(sections.map((x, k) => (k === i ? s : x)))
  const [addType, setAddType] = useState<Record<number, Block['type']>>({})
  return (
    <div className="space-y-5">
      {sections.map((s, i) => (
        <div key={i} className="border border-crimson/30 bg-forest/40 p-4">
          <div className="mb-3 flex items-center justify-between"><p className="font-display text-sm font-bold tracking-[0.3em] text-crimson-text">SECTION {String(i + 1).padStart(2, '0')}</p>
            <div className="flex gap-1"><button type="button" onClick={() => onChange(move(sections, i, -1))} aria-label="Move section up" className="p-1 text-soft hover:text-white"><ArrowUp size={14} /></button>
              <button type="button" onClick={() => onChange(move(sections, i, 1))} aria-label="Move section down" className="p-1 text-soft hover:text-white"><ArrowDown size={14} /></button>
              <button type="button" onClick={() => onChange(sections.filter((_, k) => k !== i))} aria-label="Remove section" className="p-1 text-soft hover:text-[#ff8a89]"><Trash2 size={14} /></button></div></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input className={inputCls} aria-label="Section heading" placeholder="Heading" value={s.heading} onChange={(e) => setSection(i, { ...s, heading: e.target.value })} />
            <input className={inputCls} aria-label="Section id" placeholder="anchor-id (lowercase-with-hyphens)" value={s.id} onChange={(e) => setSection(i, { ...s, id: e.target.value })} />
          </div>
          <div className="mt-4 space-y-3">
            {s.blocks.map((b, k) => (
              <RowCard key={k} onUp={() => setSection(i, { ...s, blocks: move(s.blocks, k, -1) })} onDown={() => setSection(i, { ...s, blocks: move(s.blocks, k, 1) })} onRemove={() => setSection(i, { ...s, blocks: s.blocks.filter((_, j) => j !== k) })}>
                <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-soft">{blockTypes.find((t) => t.value === b.type)?.label}</p>
                <BlockEditor block={b} onChange={(nb) => setSection(i, { ...s, blocks: s.blocks.map((x, j) => (j === k ? nb : x)) })} />
              </RowCard>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <select aria-label="Block type" className={`${inputCls} max-w-[16rem]`} value={addType[i] ?? 'paragraph'} onChange={(e) => setAddType({ ...addType, [i]: e.target.value as Block['type'] })}>{blockTypes.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select>
            <Button onClick={() => setSection(i, { ...s, blocks: [...s.blocks, newBlock(addType[i] ?? 'paragraph')] })}><Plus size={14} />Add block</Button>
          </div>
        </div>
      ))}
      <Button onClick={() => onChange([...sections, { id: `section-${sections.length + 1}`, heading: '', blocks: [] }])}><Plus size={14} />Add section</Button>
    </div>
  )
}
