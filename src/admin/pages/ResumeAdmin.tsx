import { useCallback, useEffect, useState } from 'react'
import { Eye, EyeOff, FileText, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { ApiError } from '../../api/client'
import { adminApi } from '../api'
import { Uploader } from '../editors'
import { Badge, Button, Card, Empty, ErrorBox, Modal, Spin, inputCls, labelCls, useConfirm, useToast } from '../ui'

interface Resume { id: string; title: string; description: string | null; fileUrl: string; lastUpdated: string | null; isCurrent: boolean; published: boolean; updatedAt: string }
const today = () => new Date().toISOString().slice(0, 10)

export default function ResumeAdmin() {
  const [items, setItems] = useState<Resume[]>(); const [error, setError] = useState('')
  const [edit, setEdit] = useState<{ id?: string; v: Partial<Resume> } | null>(null)
  const [saving, setSaving] = useState(false); const [formErr, setFormErr] = useState('')
  const toast = useToast(); const confirm = useConfirm()
  const load = useCallback(() => { setError(''); adminApi.get<Resume[]>('/resumes').then(setItems).catch((e) => setError(e instanceof ApiError ? e.message : 'Failed to load')) }, [])
  useEffect(load, [load])

  const save = async () => {
    if (!edit) return
    if (!edit.v.title?.trim()) return setFormErr('Please enter a title.')
    if (!edit.v.fileUrl) return setFormErr('Please upload the resume PDF.')
    setSaving(true); setFormErr('')
    const body = { title: edit.v.title, description: edit.v.description ?? '', fileUrl: edit.v.fileUrl, lastUpdated: edit.v.lastUpdated ?? '', isCurrent: !!edit.v.isCurrent, published: !!edit.v.published }
    try { if (edit.id) await adminApi.put(`/resumes/${edit.id}`, body); else await adminApi.post('/resumes', body); toast('ok', 'Resume saved.'); setEdit(null); load() }
    catch (e) { setFormErr(e instanceof ApiError ? [e.message, ...(e.details ?? []).map((d) => `${d.path}: ${d.message}`)].join(' ') : 'Saving failed.') }
    finally { setSaving(false) }
  }
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast('ok', ok); load() } catch (e) { toast('err', (e as Error).message) } }

  return (
    <section aria-label="Resume">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="font-display text-4xl font-bold uppercase tracking-wide">Resume</h1><p className="mt-1 max-w-xl text-sm text-soft">Only the version that is both <strong>current</strong> and <strong>published</strong> is public. Other versions stay private.</p></div>
        <Button variant="primary" onClick={() => { setFormErr(''); setEdit({ v: { lastUpdated: today(), isCurrent: !(items ?? []).some((r) => r.isCurrent), published: false } }) }}><Plus size={14} />Upload new resume</Button>
      </div>
      {error ? <ErrorBox message={error} onRetry={load} /> : !items ? <Spin /> : items.length === 0 ? <Empty>No resume uploaded yet. The public Resume page shows “Resume will be available soon.”</Empty> : (
        <ul className="space-y-4">{items.map((r) => (
          <li key={r.id}><Card className="p-5"><div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-4"><span className="grid h-11 w-11 shrink-0 place-items-center border border-crimson/50 bg-charcoal"><FileText size={20} className="text-crimson-text" /></span>
              <div className="min-w-0"><h2 className="font-display text-2xl font-semibold uppercase tracking-wide">{r.title}</h2>
                <div className="mt-2 flex flex-wrap gap-2">{r.isCurrent && <Badge tone="red">Current</Badge>}<Badge tone={r.published ? 'green' : 'grey'}>{r.published ? 'Published' : 'Unpublished'}</Badge>{r.isCurrent && r.published && <Badge tone="green">Live on website</Badge>}{!r.isCurrent && <Badge>Private version</Badge>}</div>
                {r.description && <p className="mt-2 text-sm text-soft">{r.description}</p>}<p className="mt-1 text-xs text-muted">Last updated: {r.lastUpdated ?? '—'}</p></div></div>
            <div className="flex flex-wrap gap-2">
              <a href={r.fileUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 border border-white/25 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] hover:border-white hover:bg-white hover:text-charcoal">View PDF</a>
              {!r.isCurrent && <Button onClick={() => void act(() => adminApi.patch(`/resumes/${r.id}/current`, {}), 'Set as current resume.')}><Star size={14} />Set current</Button>}
              <Button onClick={() => void act(() => adminApi.patch(`/resumes/${r.id}/publish`, { published: !r.published }), r.published ? 'Unpublished.' : 'Published.')}>{r.published ? <EyeOff size={14} /> : <Eye size={14} />}{r.published ? 'Unpublish' : 'Publish'}</Button>
              <Button onClick={() => { setFormErr(''); setEdit({ id: r.id, v: { ...r } }) }}><Pencil size={14} />Edit / replace</Button>
              <Button variant="danger" onClick={async () => { if (await confirm({ title: 'Delete resume', message: `Delete “${r.title}”? The PDF is removed from storage if nothing else uses it.` })) void act(() => adminApi.del(`/resumes/${r.id}`), 'Deleted.') }}><Trash2 size={14} />Delete</Button>
            </div></div></Card></li>))}</ul>
      )}
      {edit && (
        <Modal wide title={edit.id ? 'Edit resume' : 'Upload new resume'} onClose={() => !saving && setEdit(null)} footer={<><Button onClick={() => setEdit(null)} disabled={saving}>Cancel</Button><Button variant="primary" busy={saving} onClick={() => void save()}>Save</Button></>}>
          {formErr && <p role="alert" className="mb-5 border-l-2 border-crimson bg-crimson/10 px-4 py-3 text-sm">{formErr}</p>}
          <div className="space-y-5">
            <div><label htmlFor="r-title" className={labelCls}>Title <span className="text-crimson-text">*</span></label><input id="r-title" className={inputCls} value={edit.v.title ?? ''} onChange={(e) => setEdit({ ...edit, v: { ...edit.v, title: e.target.value } })} /></div>
            <div><label htmlFor="r-desc" className={labelCls}>Description</label><textarea id="r-desc" rows={2} className={inputCls} value={edit.v.description ?? ''} onChange={(e) => setEdit({ ...edit, v: { ...edit.v, description: e.target.value } })} /></div>
            <div><label htmlFor="r-date" className={labelCls}>Last updated (YYYY-MM-DD)</label><input id="r-date" className={`${inputCls} max-w-xs`} value={edit.v.lastUpdated ?? ''} onChange={(e) => setEdit({ ...edit, v: { ...edit.v, lastUpdated: e.target.value } })} /></div>
            <Uploader label="Resume PDF (max 5 MB)" value={edit.v.fileUrl} onChange={(u) => setEdit({ ...edit, v: { ...edit.v, fileUrl: u ?? '' } })} category="resume" folder="resume" />
            <div className="flex flex-wrap gap-6"><label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#A31C1B]" checked={!!edit.v.isCurrent} onChange={(e) => setEdit({ ...edit, v: { ...edit.v, isCurrent: e.target.checked } })} />Mark as current resume</label>
              <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#A31C1B]" checked={!!edit.v.published} onChange={(e) => setEdit({ ...edit, v: { ...edit.v, published: e.target.checked } })} />Published</label></div>
          </div>
        </Modal>
      )}
    </section>
  )
}
