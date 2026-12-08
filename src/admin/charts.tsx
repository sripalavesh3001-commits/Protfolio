import { useState } from 'react'

/** Dependency-free SVG charts in the dashboard's colours. Every bar / slice is keyboard-focusable and announced to screen readers. */

/** Axis maximum = 4 equal whole-number steps (1, 2, 5, 10, 20, 50 …) so every gridline label is a clean integer. */
const niceMax = (v: number) => { const raw = Math.max(1, v) / 4; const p = 10 ** Math.floor(Math.log10(raw)); const n = raw / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p * 4 }
const W = 720, H = 280, PAD = { l: 44, r: 12, t: 12, b: 34 }
const IW = W - PAD.l - PAD.r, IH = H - PAD.t - PAD.b

function Axes({ max, labels }: { max: number; labels: { i: number; text: string }[]; n: number }) {
  const ticks = [0, 1, 2, 3, 4].map((k) => (max / 4) * k)
  return (
    <g aria-hidden="true">
      {ticks.map((t) => { const y = PAD.t + IH - (t / max) * IH; return <g key={t}><line x1={PAD.l} x2={W - PAD.r} y1={y} y2={y} className="stroke-white/10" /><text x={PAD.l - 8} y={y + 4} textAnchor="end" className="fill-soft text-[11px]">{Math.round(t)}</text></g> })}
      {labels.map((l) => <text key={l.i} x={l.i} y={H - 10} textAnchor="middle" className="fill-soft text-[11px]">{l.text}</text>)}
    </g>
  )
}

export interface Point { label: string; full: string; visits: number; unique: number }

/** Daily: bars = visits, line = unique visitors. */
export function DailyChart({ data }: { data: Point[] }) {
  const [active, setActive] = useState<number | null>(null)
  const max = niceMax(Math.max(1, ...data.map((d) => d.visits), ...data.map((d) => d.unique)))
  const step = IW / data.length, bw = Math.max(2, Math.min(24, step * 0.62))
  const x = (i: number) => PAD.l + step * i + step / 2, y = (v: number) => PAD.t + IH - (v / max) * IH
  const every = Math.ceil(data.length / 8)
  // Label every Nth day, always including the latest day; drop a regular label that would collide with it.
  const lastK = data.length - 1
  const labels = data.map((d, i) => ({ i: x(i), text: d.label, k: i })).filter((l) => l.k === lastK || (l.k % every === 0 && lastK - l.k >= every * 0.7)).map(({ i, text }) => ({ i, text }))
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.unique).toFixed(1)}`).join(' ')
  const a = active !== null ? data[active] : null
  return (
    <figure>
      <p className="min-h-[1.25rem] text-xs text-soft" aria-live="polite">{a ? <><strong className="text-white">{a.full}</strong>: {a.visits} visit{a.visits === 1 ? '' : 's'}, {a.unique} unique visitor{a.unique === 1 ? '' : 's'}</> : 'Hover, tap or focus a bar for details.'}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 h-auto w-full" role="group" aria-label="Daily visits (bars) and unique visitors (line)" onMouseLeave={() => setActive(null)}>
        <Axes max={max} labels={labels} n={data.length} />
        {data.map((d, i) => (
          <g key={d.full} tabIndex={0} role="img" aria-label={`${d.full}: ${d.visits} visits, ${d.unique} unique visitors`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} onClick={() => setActive(i)} className="outline-none">
            <rect x={x(i) - step / 2} y={PAD.t} width={step} height={IH} fill="transparent" />
            <rect x={x(i) - bw / 2} y={y(d.visits)} width={bw} height={Math.max(0, PAD.t + IH - y(d.visits))} className={active === i ? 'fill-white' : 'fill-crimson'} />
          </g>
        ))}
        <path d={line} fill="none" className="stroke-white" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" pointerEvents="none" />
        {data.length <= 31 && data.map((d, i) => <circle key={i} cx={x(i)} cy={y(d.unique)} r="2.5" className="fill-charcoal stroke-white" strokeWidth="1.5" aria-hidden="true" pointerEvents="none" />)}
      </svg>
      <Legend items={[{ c: 'bg-crimson', t: 'Visits' }, { c: 'bg-white', t: 'Unique visitors' }]} />
    </figure>
  )
}

/** Monthly: grouped bars (visits, unique visitors). */
export function MonthlyChart({ data }: { data: Point[] }) {
  const [active, setActive] = useState<number | null>(null)
  const max = niceMax(Math.max(1, ...data.map((d) => d.visits), ...data.map((d) => d.unique)))
  const step = IW / data.length, bw = Math.max(3, Math.min(22, step * 0.32))
  const y = (v: number) => PAD.t + IH - (v / max) * IH
  const labels = data.map((d, i) => ({ i: PAD.l + step * i + step / 2, text: d.label }))
  const a = active !== null ? data[active] : null
  return (
    <figure>
      <p className="min-h-[1.25rem] text-xs text-soft" aria-live="polite">{a ? <><strong className="text-white">{a.full}</strong>: {a.visits} visit{a.visits === 1 ? '' : 's'}, {a.unique} unique visitor{a.unique === 1 ? '' : 's'}</> : 'Hover, tap or focus a month for details.'}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 h-auto w-full" role="group" aria-label="Monthly visits and unique visitors" onMouseLeave={() => setActive(null)}>
        <Axes max={max} labels={labels} n={data.length} />
        {data.map((d, i) => {
          const cx = PAD.l + step * i + step / 2
          return (
            <g key={d.full} tabIndex={0} role="img" aria-label={`${d.full}: ${d.visits} visits, ${d.unique} unique visitors`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} onClick={() => setActive(i)} className="outline-none">
              <rect x={cx - step / 2} y={PAD.t} width={step} height={IH} fill="transparent" />
              <rect x={cx - bw - 1} y={y(d.visits)} width={bw} height={Math.max(0, PAD.t + IH - y(d.visits))} className="fill-crimson" opacity={active === null || active === i ? 1 : 0.55} />
              <rect x={cx + 1} y={y(d.unique)} width={bw} height={Math.max(0, PAD.t + IH - y(d.unique))} className="fill-white" opacity={active === null || active === i ? 1 : 0.55} />
            </g>
          )
        })}
      </svg>
      <Legend items={[{ c: 'bg-crimson', t: 'Visits' }, { c: 'bg-white', t: 'Unique visitors' }]} />
    </figure>
  )
}

export function Legend({ items }: { items: { c: string; t: string }[] }) {
  return <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-soft">{items.map((i) => <li key={i.t} className="flex items-center gap-2"><span aria-hidden="true" className={`h-2.5 w-2.5 ${i.c}`} />{i.t}</li>)}</ul>
}

/** Donut with a centre label. Slices with value 0 are skipped. */
export function Donut({ parts, centre, sub }: { parts: { label: string; value: number; className: string }[]; centre: string; sub: string }) {
  const total = parts.reduce((a, p) => a + p.value, 0), R = 54, C = 2 * Math.PI * R
  let off = 0
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
      <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0" role="img" aria-label={parts.map((p) => `${p.label}: ${p.value}`).join(', ')}>
        <circle cx="70" cy="70" r={R} fill="none" strokeWidth="16" className="stroke-white/10" />
        {total > 0 && parts.filter((p) => p.value > 0).map((p) => {
          const len = (p.value / total) * C, el = <circle key={p.label} cx="70" cy="70" r={R} fill="none" strokeWidth="16" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} transform="rotate(-90 70 70)" className={p.className} />
          off += len; return el
        })}
        <text x="70" y="68" textAnchor="middle" className="fill-white font-display text-[26px] font-bold">{centre}</text>
        <text x="70" y="86" textAnchor="middle" className="fill-soft text-[9px] uppercase tracking-widest">{sub}</text>
      </svg>
      <ul className="space-y-1.5 text-sm">{parts.map((p) => <li key={p.label} className="flex items-center gap-2"><span aria-hidden="true" className={`h-2.5 w-2.5 ${p.className.replace('stroke-', 'bg-')}`} /><span className="text-soft">{p.label}</span><span className="ml-auto pl-4 font-semibold">{p.value}</span></li>)}</ul>
    </div>
  )
}
