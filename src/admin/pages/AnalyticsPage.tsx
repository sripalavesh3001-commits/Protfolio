import { useCallback, useEffect, useMemo, useState } from 'react'
import { BarChart3, CalendarDays, RefreshCw, Repeat, Users, type LucideIcon } from 'lucide-react'
import { ApiError } from '../../api/client'
import { adminApi } from '../api'
import { Donut, DailyChart, MonthlyChart, type Point } from '../charts'
import { Button, Card, Empty, ErrorBox, Spin } from '../ui'

interface Analytics {
  totals: { totalVisits: number; uniqueVisitors: number; todaysVisitors: number; todaysVisits: number; returningVisitors: number; newVisitors: number }
  daily: { date: string; visits: number; uniqueVisitors: number; returningVisits: number }[]
  monthly: { month: string; visits: number; uniqueVisitors: number; returningVisits: number }[]
  today: string; timezone: string; trackingSince: string | null; generatedAt: string
}
const RANGES = [7, 30, 90] as const
const fmt = (n: number) => n.toLocaleString('en-IN')
const dayLabel = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const dayFull = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const monthLabel = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })
const monthFull = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })

function Stat({ Icon, label, value, note }: { Icon: LucideIcon; label: string; value: number; note?: string }) {
  return (
    <li className="relative border border-white/10 bg-forest/70 p-5">
      <span aria-hidden="true" className="absolute left-0 top-0 h-8 w-[3px] bg-crimson" />
      <Icon size={20} className="text-crimson-text" aria-hidden="true" />
      <p className="mt-4 font-display text-5xl font-bold">{fmt(value)}</p>
      <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-soft">{label}</p>
      {note && <p className="mt-2 text-xs text-muted">{note}</p>}
    </li>
  )
}

export default function AnalyticsPage() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30)
  const [data, setData] = useState<Analytics>(); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const load = useCallback(() => {
    setErr(''); setBusy(true)
    adminApi.get<Analytics>(`/analytics?days=${days}&months=12`).then(setData).catch((e) => setErr(e instanceof ApiError ? e.message : 'Failed to load analytics')).finally(() => setBusy(false))
  }, [days])
  useEffect(load, [load])

  const daily = useMemo<Point[]>(() => (data?.daily ?? []).map((d) => ({ label: dayLabel(d.date), full: dayFull(d.date), visits: d.visits, unique: d.uniqueVisitors })), [data])
  const monthly = useMemo<Point[]>(() => (data?.monthly ?? []).map((m) => ({ label: monthLabel(m.month), full: monthFull(m.month), visits: m.visits, unique: m.uniqueVisitors })), [data])

  if (err && !data) return <ErrorBox message={err} onRetry={load} />
  if (!data) return <Spin />
  const t = data.totals
  const rangeVisits = data.daily.reduce((a, d) => a + d.visits, 0)
  const retPct = t.uniqueVisitors ? Math.round((t.returningVisitors / t.uniqueVisitors) * 100) : 0
  return (
    <section aria-label="Visitor Analytics" className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold uppercase tracking-wide">Visitor Analytics</h1>
          <p className="mt-1 text-sm text-soft">Live figures from the database. Anonymous: no names, IP addresses or locations are stored.</p>
        </div>
        <div className="flex items-center gap-2">
          <div role="group" aria-label="Daily chart range" className="flex border border-white/15">
            {RANGES.map((r) => <button key={r} type="button" aria-pressed={days === r} onClick={() => setDays(r)} className={`px-3 py-2 text-xs uppercase tracking-[0.15em] transition ${days === r ? 'bg-crimson text-white' : 'text-soft hover:text-white'}`}>{r}d</button>)}
          </div>
          <Button onClick={load} busy={busy}><RefreshCw size={14} />Refresh</Button>
        </div>
      </div>
      {err && <ErrorBox message={err} onRetry={load} />}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat Icon={BarChart3} label="Total Website Visits" value={t.totalVisits} note="Each browsing session counts once" />
        <Stat Icon={Users} label="Total Unique Visitors" value={t.uniqueVisitors} note="Distinct browsers" />
        <Stat Icon={CalendarDays} label="Today's Visitors" value={t.todaysVisitors} note={`${fmt(t.todaysVisits)} visit${t.todaysVisits === 1 ? '' : 's'} today`} />
        <Stat Icon={Repeat} label="Returning Visitors" value={t.returningVisitors} note={`${retPct}% of unique visitors`} />
      </ul>

      {t.totalVisits === 0 ? <Empty>No visits recorded yet. Open the public portfolio in another browser and this page will update.</Empty> : (<>
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-display text-2xl font-semibold uppercase tracking-wide">Daily visitor statistics</h2><p className="text-xs text-muted">Last {days} days · {fmt(rangeVisits)} visits</p></div>
          <DailyChart data={daily} />
          <details className="mt-5 group"><summary className="cursor-pointer text-xs uppercase tracking-[0.2em] text-soft hover:text-white">View as table</summary>
            <div className="mt-3 max-h-80 overflow-auto border border-white/10">
              <table className="w-full min-w-[26rem] text-left text-sm"><thead className="sticky top-0 bg-charcoal text-[10px] uppercase tracking-[0.2em] text-soft"><tr><th className="px-3 py-2">Date</th><th className="px-3 py-2 text-right">Visits</th><th className="px-3 py-2 text-right">Unique</th><th className="px-3 py-2 text-right">Returning</th></tr></thead>
                <tbody className="divide-y divide-white/10">{[...data.daily].reverse().map((d) => <tr key={d.date} className={d.date === data.today ? 'bg-white/[0.04]' : ''}><td className="px-3 py-2">{dayFull(d.date)}{d.date === data.today && <span className="ml-2 text-[10px] uppercase tracking-widest text-crimson-text">Today</span>}</td><td className="px-3 py-2 text-right tabular-nums">{d.visits}</td><td className="px-3 py-2 text-right tabular-nums">{d.uniqueVisitors}</td><td className="px-3 py-2 text-right tabular-nums">{d.returningVisits}</td></tr>)}</tbody></table>
            </div>
          </details>
        </Card>

        <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 font-display text-2xl font-semibold uppercase tracking-wide">Monthly visitor statistics</h2>
            <MonthlyChart data={monthly} />
            <details className="mt-5"><summary className="cursor-pointer text-xs uppercase tracking-[0.2em] text-soft hover:text-white">View as table</summary>
              <div className="mt-3 overflow-x-auto border border-white/10">
                <table className="w-full min-w-[26rem] text-left text-sm"><thead className="bg-charcoal text-[10px] uppercase tracking-[0.2em] text-soft"><tr><th className="px-3 py-2">Month</th><th className="px-3 py-2 text-right">Visits</th><th className="px-3 py-2 text-right">Unique</th><th className="px-3 py-2 text-right">Returning</th></tr></thead>
                  <tbody className="divide-y divide-white/10">{[...data.monthly].reverse().map((m) => <tr key={m.month}><td className="px-3 py-2">{monthFull(m.month)}</td><td className="px-3 py-2 text-right tabular-nums">{m.visits}</td><td className="px-3 py-2 text-right tabular-nums">{m.uniqueVisitors}</td><td className="px-3 py-2 text-right tabular-nums">{m.returningVisits}</td></tr>)}</tbody></table>
              </div>
            </details>
          </Card>
          <Card className="p-5 sm:p-6">
            <h2 className="mb-5 font-display text-2xl font-semibold uppercase tracking-wide">New vs returning</h2>
            <Donut centre={`${retPct}%`} sub="returning" parts={[{ label: 'New visitors', value: t.newVisitors, className: 'stroke-white' }, { label: 'Returning visitors', value: t.returningVisitors, className: 'stroke-crimson' }]} />
            <p className="mt-5 text-xs leading-relaxed text-muted">A returning visitor is a browser that came back for a separate visit (30+ minutes after its previous one). Refreshing or browsing pages never counts as a new visit.</p>
          </Card>
        </div>
      </>)}
      <p className="text-xs text-muted">Days are counted in {data.timezone}{data.trackingSince ? ` · tracking since ${new Date(data.trackingSince).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''} · your own visits are not counted in browsers where you have signed in to this dashboard.</p>
    </section>
  )
}
