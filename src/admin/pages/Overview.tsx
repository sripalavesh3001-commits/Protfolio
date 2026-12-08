import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, Briefcase, FileText, FolderKanban, Inbox, Trophy, Wrench, type LucideIcon } from 'lucide-react'
import { ApiError } from '../../api/client'
import { adminApi } from '../api'
import { Badge, Card, Empty, ErrorBox, Spin } from '../ui'

interface Dash {
  counts: Record<'skills' | 'projects' | 'experiences' | 'certifications' | 'achievements', { total: number; published: number }>
  resume: { status: 'published' | 'unpublished' | 'none'; title?: string; lastUpdated?: string | null }
  messages: { unread: number; total: number }
  activity: { id: string; action: string; entity: string; summary: string; createdAt: string }[]
}
const cards: { key: keyof Dash['counts']; label: string; to: string; Icon: LucideIcon }[] = [
  { key: 'skills', label: 'Total Skills', to: 'skills', Icon: Wrench }, { key: 'projects', label: 'Total Projects', to: 'projects', Icon: FolderKanban },
  { key: 'experiences', label: 'Total Experiences', to: 'experience', Icon: Briefcase }, { key: 'certifications', label: 'Total Certifications', to: 'certifications', Icon: Award },
]
const ago = (iso: string) => { const s = (Date.now() - new Date(iso).getTime()) / 1000; if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)} min ago`; if (s < 86400) return `${Math.floor(s / 3600)} h ago`; return new Date(iso).toLocaleDateString('en-GB') }

export default function Overview() {
  const [d, setD] = useState<Dash>(); const [err, setErr] = useState('')
  const load = useCallback(() => { setErr(''); adminApi.get<Dash>('/dashboard').then(setD).catch((e) => setErr(e instanceof ApiError ? e.message : 'Failed to load')) }, [])
  useEffect(load, [load])
  if (err) return <ErrorBox message={err} onRetry={load} />
  if (!d) return <Spin />
  return (
    <div className="space-y-8">
      <div><h1 className="font-display text-4xl font-bold uppercase tracking-wide">Overview</h1><p className="mt-1 text-sm text-soft">Live figures from the database.</p></div>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ key, label, to, Icon }) => (
          <li key={key}><Link to={to} className="group relative block border border-white/10 bg-forest/70 p-5 transition hover:border-crimson/60">
            <span aria-hidden="true" className="absolute left-0 top-0 h-8 w-[3px] bg-crimson transition-all group-hover:h-full" />
            <Icon size={20} className="text-crimson-text" aria-hidden="true" /><p className="mt-4 font-display text-5xl font-bold">{d.counts[key].total}</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-soft">{label}</p><p className="mt-2 text-xs text-muted">{d.counts[key].published} published</p></Link></li>
        ))}
        <li><Link to="resume" className="group relative block h-full border border-white/10 bg-forest/70 p-5 transition hover:border-crimson/60">
          <span aria-hidden="true" className="absolute left-0 top-0 h-8 w-[3px] bg-crimson" /><FileText size={20} className="text-crimson-text" aria-hidden="true" />
          <p className="mt-4 text-[10px] uppercase tracking-[0.2em] text-soft">Current Resume</p>
          <div className="mt-2">{d.resume.status === 'none' ? <Badge>None uploaded</Badge> : <Badge tone={d.resume.status === 'published' ? 'green' : 'red'}>{d.resume.status === 'published' ? 'Published' : 'Unpublished'}</Badge>}</div>
          {d.resume.title && <p className="mt-2 truncate text-sm">{d.resume.title}</p>}</Link></li>
        <li><Link to="messages" className="group relative block h-full border border-white/10 bg-forest/70 p-5 transition hover:border-crimson/60">
          <span aria-hidden="true" className="absolute left-0 top-0 h-8 w-[3px] bg-crimson" /><Inbox size={20} className="text-crimson-text" aria-hidden="true" />
          <p className="mt-4 font-display text-5xl font-bold">{d.messages.unread}</p><p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-soft">Unread Messages</p><p className="mt-2 text-xs text-muted">{d.messages.total} total</p></Link></li>
      </ul>
      <Card className="p-5 sm:p-6"><h2 className="mb-4 font-display text-2xl font-semibold uppercase tracking-wide">Recent activity</h2>
        {d.activity.length === 0 ? <Empty>No activity recorded yet.</Empty> : (
          <ul className="divide-y divide-white/10">{d.activity.map((a) => <li key={a.id} className="flex items-center justify-between gap-4 py-3 text-sm"><span className="min-w-0 truncate"><Badge>{a.action}</Badge> <span className="ml-2">{a.summary}</span></span><time className="shrink-0 text-xs text-muted" dateTime={a.createdAt}>{ago(a.createdAt)}</time></li>)}</ul>)}
      </Card>
    </div>
  )
}
