import type { Experience } from '../data/experiences'

function fmt(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y) return iso
  const month = m ? new Date(y, m - 1, d || 1).toLocaleString('en-GB', { month: 'short' }) : ''
  return [d || '', month, y].filter(Boolean).join(' ')
}

/** Human-readable duration, or undefined when no dates were provided. */
export function formatDuration(e: Pick<Experience, 'startDate' | 'endDate' | 'ongoing'>): string | undefined {
  if (!e.startDate) return undefined
  const start = fmt(e.startDate)
  if (e.ongoing) return `${start} – Present`
  if (e.endDate && e.endDate !== e.startDate) return `${start} – ${fmt(e.endDate)}`
  return start
}

/** Formats a single ISO date ('YYYY-MM' or 'YYYY-MM-DD'). */
export const formatDate = fmt
