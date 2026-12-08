import { useCallback, useEffect, useState } from 'react'
import { ApiError } from './client'

const cache = new Map<string, { data: unknown; ts: number }>()
const inflight = new Map<string, Promise<unknown>>()
const FRESH_MS = 20_000

export const clearContentCache = () => { cache.clear(); inflight.clear() }

export interface Resource<T> { data?: T; error?: ApiError; loading: boolean; reload: () => void }

/** Fetches once per key (shared between Home previews and full pages), shows cached data instantly, and revalidates. */
export function useResource<T>(key: string, fetcher: () => Promise<T>): Resource<T> {
  const [state, setState] = useState<{ data?: T; error?: ApiError; loading: boolean }>(() => (cache.has(key) ? { data: cache.get(key)!.data as T, loading: false } : { loading: true }))
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    const hit = cache.get(key)
    if (hit && tick === 0 && Date.now() - hit.ts < FRESH_MS) { setState({ data: hit.data as T, loading: false }); return }
    setState(hit ? { data: hit.data as T, loading: true } : { loading: true })
    const p = (inflight.get(key) as Promise<T> | undefined) ?? fetcher().finally(() => inflight.delete(key))
    inflight.set(key, p)
    p.then((d) => { cache.set(key, { data: d, ts: Date.now() }); if (alive) setState({ data: d, loading: false }) })
      .catch((e) => { if (alive) setState((s) => ({ data: s.data, error: e instanceof ApiError ? e : new ApiError(0, 'Something went wrong.'), loading: false })) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick])

  const reload = useCallback(() => { cache.delete(key); inflight.delete(key); setTick((t) => t + 1) }, [key])
  return { ...state, reload }
}
