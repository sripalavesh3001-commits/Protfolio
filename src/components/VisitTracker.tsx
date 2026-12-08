import { useEffect } from 'react'
import { trackVisit } from '../lib/analytics'

/** Records one anonymous visit per browsing session (renders nothing). */
export default function VisitTracker() {
  useEffect(() => { void trackVisit() }, [])
  return null
}
