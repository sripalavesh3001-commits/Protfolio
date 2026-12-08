import { useCallback, useEffect, useState } from 'react'
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react'
import { ApiError } from '../../api/client'
import { adminApi } from '../api'
import { BlocksEditor, DocumentsEditor, FactsEditor, GalleryEditor, LinesEditor, TeamEditor, Uploader } from '../editors'
import type { FieldDef, ResourceConfig } from '../resources'
import { Button, Empty, ErrorBox, Modal, Spin, inputCls, labelCls, useConfirm, useToast } from '../ui'

type Values = Record<string, any>
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v))

function prepare(cfg: ResourceConfig, v: Values): Values {
  const out: Values = { ...clone(v) }
  for (const k of ['id', 'createdAt', 'updatedAt']) delete out[k]
  for (const f of cfg.fields) {
    if (f.type === 'number') out[f.name] = Number(out[f.name] ?? 0)
    else if (f.type === 'lines') out[f.name] = (out[f.name] ?? []).map((s: string) => s.trim()).filter(Boolean)
    else if (f.type === 'gallery') out[f.name] = (out[f.name] ?? []).filter((i: { src: string }) => i.src)
    else if (f.type === 'documents') out[f.name] = (out[f.name] ?? []).filter((d: { url: string }) => d.url)
    else if (f.type === 'image' || f.type === 'file') out[f.name] = out[f.name] || null
  }
  return out
}

function FieldView({ f, values, set, errs }: { f: FieldDef; values: Values; set: (n: string, v: unknown) => void; errs: Record<string, string> }) {
  if (f.type === 'heading') return <h3 className="mt-2 border-t border-white/10 pt-5 font-display text-2xl font-semibold uppercase tracking-wide">{f.label}</h3>
  const id = `f-${f.name}`; const err = errs[f.name]; const val = values[f.name]
  const wrap = (child: React.ReactNode, wide = true) => (
    <div className={wide ? 'sm:col-span-2' : ''}>{f.type !== 'checkbox' && <label htmlFor={id} className={labelCls}>{f.label}{'required' in f && f.required && <span className="text-crimson-text"> *</span>}</label>}
      {child}{'help' in f && f.help && <p className="mt-1 text-xs text-muted">{f.help}</p>}{err && <p role="alert" className="mt-1.5 text-xs text-[#ff8a89]">{err}</p>}</div>)
  switch (f.type) {
    case 'text': case 'date': return wrap(<input id={id} className={inputCls} value={val ?? ''} placeholder={'placeholder' in f ? f.placeholder : undefined} onChange={(e) => set(f.name, e.target.value)} aria-invalid={!!err} />, false)
    case 'number': return wrap(<input id={id} type="number" min={0} className={inputCls} value={val ?? 0} onChange={(e) => set(f.name, e.target.value)} />, false)
    case 'textarea': return wrap(<textarea id={id} rows={f.rows ?? 3} className={inputCls} value={val ?? ''} onChange={(e) => set(f.name, e.target.value)} aria-invalid={!!err} />)
    case 'select': { const o = typeof f.options === 'function' ? f.options(values) : f.options
      return wrap(<select id={id} className={inputCls} value={val ?? ''} onChange={(e) => set(f.name, e.target.value)}>{o.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select>, false) }
    case 'checkbox': return (<div className="flex items-center gap-3 pt-6"><input id={id} type="checkbox" className="h-4 w-4 accent-[#A31C1B]" checked={!!val} onChange={(e) => set(f.name, e.target.checked)} /><label htmlFor={id} className="text-sm">{f.label}</label></div>)
    case 'lines': return wrap(<LinesEditor value={val} onChange={(v) => set(f.name, v)} />)
    case 'facts': return wrap(<FactsEditor value={val} onChange={(v) => set(f.name, v)} />)
    case 'blocks': return wrap(<BlocksEditor value={val} onChange={(v) => set(f.name, v)} />)
    case 'team': return wrap(<TeamEditor value={val} onChange={(v) => set(f.name, v)} />)
    case 'gallery': return wrap(<GalleryEditor value={val} onChange={(v) => set(f.name, v)} folder={f.folder ?? 'misc'} />)
    case 'documents': return wrap(<DocumentsEditor value={val} onChange={(v) => set(f.name, v)} folder={f.folder ?? 'misc'} />)
    case 'image': return wrap(<Uploader value={val} onChange={(u) => set(f.name, u)} category="image" folder={f.folder} />)
    case 'file': return wrap(<Uploader value={val} onChange={(u) => set(f.name, u)} category="document" folder={f.folder} />)
  }
}

export default function ResourcePage({ config, embedded }: { config: ResourceConfig; embedded?: boolean }) {
  const [items, setItems] = useState<Values[]>(); const [error, setError] = useState('')
  const [editing, setEditing] = useState<{ id?: string; values: Values } | null>(null)
  const [saving, setSaving] = useState(false); const [errs, setErrs] = useState<Record<string, string>>({}); const [formError, setFormError] = useState('')
  const toast = useToast(); const confirm = useConfirm()

  const load = useCallback(() => { setError(''); adminApi.get<Values[]>(config.path).then(setItems).catch((e) => setError(e instanceof ApiError ? e.message : 'Failed to load')) }, [config.path])
  useEffect(() => { setItems(undefined); load() }, [load])

  const openCreate = () => { setErrs({}); setFormError(''); setEditing({ values: { ...clone(config.defaults), displayOrder: (items ?? []).reduce((m, r) => Math.max(m, r.displayOrder ?? 0), 0) + 1 } }) }
  const openEdit = (r: Values) => { setErrs({}); setFormError(''); setEditing({ id: r.id, values: clone(r) }) }
  const setValue = (n: string, v: unknown) => setEditing((e) => {
    if (!e) return e
    const values = { ...e.values, [n]: v }
    if (n === 'category' && config.key === 'experiences') values.type = v === 'academic' ? 'Workshop' : 'Industrial Training'
    return { ...e, values }
  })

  const save = async () => {
    if (!editing) return
    setSaving(true); setErrs({}); setFormError('')
    try {
      const body = prepare(config, editing.values)
      if (editing.id) await adminApi.put(`${config.path}/${editing.id}`, body); else await adminApi.post(config.path, body)
      toast('ok', `${config.singular[0].toUpperCase()}${config.singular.slice(1)} ${editing.id ? 'updated' : 'created'}.`); setEditing(null); load()
    } catch (e) {
      if (e instanceof ApiError) {
        const fe: Record<string, string> = {}
        for (const d of e.details ?? []) { const k = d.path.split('.')[0] || '_'; fe[k] = fe[k] ? `${fe[k]} • ${d.path}: ${d.message}` : d.path.includes('.') ? `${d.path}: ${d.message}` : d.message }
        setErrs(fe); setFormError(e.message)
      } else setFormError('Saving failed. Please try again.')
    } finally { setSaving(false) }
  }
  const togglePublish = async (r: Values) => { try { await adminApi.patch(`${config.path}/${r.id}/publish`, { published: !r.published }); toast('ok', r.published ? 'Unpublished.' : 'Published.'); load() } catch (e) { toast('err', (e as Error).message) } }
  const remove = async (r: Values) => {
    if (!(await confirm({ title: `Delete ${config.singular}`, message: `Delete “${r.title ?? r.name ?? r.label}”? This cannot be undone. Files that are no longer used will be removed from storage.` }))) return
    try { await adminApi.del(`${config.path}/${r.id}`); toast('ok', 'Deleted.'); load() } catch (e) { toast('err', (e as Error).message) }
  }

  return (
    <section aria-label={config.title}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        {embedded ? <h2 className="font-display text-2xl font-semibold uppercase tracking-wide">{config.title}</h2> : <div><h1 className="font-display text-4xl font-bold uppercase tracking-wide">{config.title}</h1><p className="mt-1 text-sm text-soft">Changes appear on the public website immediately for published items.</p></div>}
        <Button variant="primary" onClick={openCreate}><Plus size={14} />Add {config.singular}</Button>
      </div>
      {error ? <ErrorBox message={error} onRetry={load} /> : !items ? <Spin /> : items.length === 0 ? <Empty>No {config.title.toLowerCase()} yet. Use “Add {config.singular}” to create the first one.</Empty> : (
        <div className="overflow-x-auto border border-white/10">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="bg-forest text-[10px] uppercase tracking-[0.2em] text-soft"><tr>{config.columns.map((c) => <th key={c.label} className="px-4 py-3 font-medium">{c.label}</th>)}<th className="px-4 py-3 text-right font-medium">Actions</th></tr></thead>
            <tbody>{items.map((r) => (
              <tr key={r.id} className="border-t border-white/10 align-top hover:bg-white/[0.03]">
                {config.columns.map((c, i) => <td key={c.label} className={`px-4 py-3 ${i === 0 ? 'font-medium text-white' : 'text-soft'}`}>{c.render(r)}</td>)}
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <button type="button" onClick={() => openEdit(r)} aria-label={`Edit ${r.title ?? r.name ?? r.label}`} className="p-2 text-soft hover:text-white"><Pencil size={16} /></button>
                  <button type="button" onClick={() => void togglePublish(r)} aria-label={r.published ? 'Unpublish' : 'Publish'} title={r.published ? 'Unpublish' : 'Publish'} className="p-2 text-soft hover:text-white">{r.published ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                  <button type="button" onClick={() => void remove(r)} aria-label={`Delete ${r.title ?? r.name ?? r.label}`} className="p-2 text-soft hover:text-[#ff8a89]"><Trash2 size={16} /></button>
                </td></tr>))}</tbody>
          </table>
        </div>
      )}
      {editing && (
        <Modal wide title={`${editing.id ? 'Edit' : 'Add'} ${config.singular}`} onClose={() => !saving && setEditing(null)}
          footer={<><Button onClick={() => setEditing(null)} disabled={saving}>Cancel</Button><Button variant="primary" busy={saving} onClick={() => void save()}>{saving ? 'Saving…' : 'Save'}</Button></>}>
          {formError && <p role="alert" className="mb-5 border-l-2 border-crimson bg-crimson/10 px-4 py-3 text-sm">{formError}</p>}
          <div className="grid gap-5 sm:grid-cols-2">{config.fields.map((f, i) => <FieldView key={`${f.type}-${'name' in f ? f.name : i}`} f={f} values={editing.values} set={setValue} errs={errs} />)}</div>
        </Modal>
      )}
    </section>
  )
}
