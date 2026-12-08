import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, MessageSquare, RefreshCw, ThumbsDown, ThumbsUp, Trash2, type LucideIcon } from 'lucide-react'
import { ApiError } from '../../api/client'
import { adminApi } from '../api'
import { Donut } from '../charts'
import { Badge, Button, Card, Empty, ErrorBox, Spin, useConfirm, useToast } from '../ui'

interface Item { id: string; number: number; visitor: string; response: 'YES' | 'NO'; message: string | null; createdAt: string }
interface Summary { yes: number; no: number; total: number; positivePercent: number; negativePercent: number }
interface Page { summary: Summary; items: Item[]; page: number; pageSize: number; total: number; pages: number }
type Filter = 'ALL' | 'YES' | 'NO'
const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const PAGE_SIZE = 15

function Stat({ Icon, label, value, note }: { Icon: LucideIcon; label: string; value: string | number; note?: string }) {
  return (
    <li className="relative border border-white/10 bg-forest/70 p-5">
      <span aria-hidden="true" className="absolute left-0 top-0 h-8 w-[3px] bg-crimson" />
      <Icon size={20} className="text-crimson-text" aria-hidden="true" />
      <p className="mt-4 font-display text-5xl font-bold">{value}</p>
      <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-soft">{label}</p>
      {note && <p className="mt-2 text-xs text-muted">{note}</p>}
    </li>
  )
}
const Resp = ({ r }: { r: Item['response'] }) => <Badge tone={r === 'YES' ? 'green' : 'red'}>{r}</Badge>
const Text = ({ m }: { m: string | null }) => m ? <p className="whitespace-pre-wrap break-words">{m}</p> : <span className="text-muted">No written feedback</span>

export default function FeedbackPage() {
  const [filter, setFilter] = useState<Filter>('ALL'); const [page, setPage] = useState(1)
  const [data, setData] = useState<Page>(); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const toast = useToast(); const confirm = useConfirm()
  const load = useCallback(() => {
    setErr(''); setBusy(true)
    const qs = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) }); if (filter !== 'ALL') qs.set('response', filter)
    adminApi.get<Page>(`/feedback?${qs}`).then(setData).catch((e) => setErr(e instanceof ApiError ? e.message : 'Failed to load feedback')).finally(() => setBusy(false))
  }, [filter, page])
  useEffect(load, [load])
  const pick = (f: Filter) => { setFilter(f); setPage(1) }
  const remove = async (i: Item) => {
    if (!(await confirm({ title: 'Delete feedback', message: `Delete the response from ${i.visitor}? This cannot be undone.` }))) return
    try { await adminApi.del(`/feedback/${i.id}`); toast('ok', 'Feedback deleted.'); if (data && data.items.length === 1 && page > 1) setPage(page - 1); else load() } catch (e) { toast('err', (e as Error).message) }
  }

  if (err && !data) return <ErrorBox message={err} onRetry={load} />
  if (!data) return <Spin />
  const s = data.summary
  const tabs: { key: Filter; label: string; n: number }[] = [{ key: 'ALL', label: 'All', n: s.total }, { key: 'YES', label: 'YES', n: s.yes }, { key: 'NO', label: 'NO', n: s.no }]
  return (
    <section aria-label="Portfolio Feedback" className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-display text-4xl font-bold uppercase tracking-wide">Portfolio Feedback</h1><p className="mt-1 text-sm text-soft">Answers to “Did you like my portfolio?” from visitors leaving the site.</p></div>
        <Button onClick={load} busy={busy}><RefreshCw size={14} />Refresh</Button>
      </div>
      {err && <ErrorBox message={err} onRetry={load} />}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat Icon={ThumbsUp} label="Total YES Responses" value={s.yes} />
        <Stat Icon={ThumbsDown} label="Total NO Responses" value={s.no} />
        <Stat Icon={MessageSquare} label="Total Feedback Submissions" value={s.total} />
        <Stat Icon={ThumbsUp} label="Positive Feedback" value={`${s.positivePercent}%`} />
        <Stat Icon={ThumbsDown} label="Negative Feedback" value={`${s.negativePercent}%`} />
      </ul>

      {s.total > 0 && (
        <Card className="p-5 sm:p-6">
          <h2 className="mb-5 font-display text-2xl font-semibold uppercase tracking-wide">Overall sentiment</h2>
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:gap-10">
            <Donut centre={`${s.positivePercent}%`} sub="liked it" parts={[{ label: 'YES (liked it)', value: s.yes, className: 'stroke-crimson' }, { label: 'NO (did not like it)', value: s.no, className: 'stroke-white' }]} />
            <div className="min-w-0 flex-1" aria-hidden="true">
              <div className="flex h-4 w-full overflow-hidden bg-white/10"><div className="h-full bg-crimson" style={{ width: `${s.positivePercent}%` }} /><div className="h-full bg-white" style={{ width: `${s.negativePercent}%` }} /></div>
              <div className="mt-2 flex justify-between text-xs text-soft"><span>{s.positivePercent}% positive</span><span>{s.negativePercent}% negative</span></div>
            </div>
          </div>
        </Card>
      )}

      <Card className="p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold uppercase tracking-wide">All feedback</h2>
          <div role="group" aria-label="Filter by response" className="flex border border-white/15">
            {tabs.map((t) => <button key={t.key} type="button" aria-pressed={filter === t.key} onClick={() => pick(t.key)} className={`px-4 py-2 text-xs uppercase tracking-[0.15em] transition ${filter === t.key ? 'bg-crimson text-white' : 'text-soft hover:text-white'}`}>{t.label} <span className="opacity-70">({t.n})</span></button>)}
          </div>
        </div>
        {data.items.length === 0 ? <Empty>{s.total === 0 ? 'No feedback yet. Answers appear here when visitors leave the portfolio using the Back button.' : `No ${filter} responses.`}</Empty> : (<>
          <div className="hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/15 text-[10px] uppercase tracking-[0.2em] text-soft"><tr><th className="w-32 px-3 py-3">Visitor</th><th className="w-28 px-3 py-3">Response</th><th className="px-3 py-3">Written Feedback</th><th className="w-44 px-3 py-3">Date</th><th className="w-12 px-3 py-3"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody className="divide-y divide-white/10">
                {data.items.map((i) => (
                  <tr key={i.id} className="align-top transition hover:bg-white/[0.03]">
                    <td className="px-3 py-3 font-medium">{i.visitor}</td><td className="px-3 py-3"><Resp r={i.response} /></td>
                    <td className="px-3 py-3"><Text m={i.message} /></td><td className="px-3 py-3 text-xs text-soft"><time dateTime={i.createdAt}>{when(i.createdAt)}</time></td>
                    <td className="px-3 py-3 text-right"><button type="button" onClick={() => void remove(i)} aria-label={`Delete feedback from ${i.visitor}`} className="p-1 text-muted transition hover:text-[#ff8a89]"><Trash2 size={16} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="divide-y divide-white/10 border border-white/10 md:hidden">
            {data.items.map((i) => (
              <li key={i.id} className="space-y-2 p-4 text-sm">
                <div className="flex items-center justify-between gap-3"><span className="font-medium">{i.visitor}</span><Resp r={i.response} /></div>
                <Text m={i.message} />
                <div className="flex items-center justify-between gap-3 text-xs text-soft"><time dateTime={i.createdAt}>{when(i.createdAt)}</time><button type="button" onClick={() => void remove(i)} aria-label={`Delete feedback from ${i.visitor}`} className="p-1 text-muted hover:text-[#ff8a89]"><Trash2 size={16} /></button></div>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-center justify-between gap-4 text-xs text-soft">
            <p>Showing {(data.page - 1) * data.pageSize + 1}–{(data.page - 1) * data.pageSize + data.items.length} of {data.total} · latest first</p>
            <div className="flex items-center gap-2">
              <Button onClick={() => setPage(page - 1)} disabled={page <= 1 || busy} aria-label="Previous page"><ChevronLeft size={14} /></Button>
              <span className="tabular-nums">{data.page} / {data.pages}</span>
              <Button onClick={() => setPage(page + 1)} disabled={page >= data.pages || busy} aria-label="Next page"><ChevronRight size={14} /></Button>
            </div>
          </div>
        </>)}
      </Card>
    </section>
  )
}
