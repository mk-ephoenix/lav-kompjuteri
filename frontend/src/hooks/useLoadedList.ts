import { useEffect, useState } from 'react'
import { errorMessage, type LoadState } from './useRecordList'

/**
 * A read-only list loaded by `load` (e.g. the payouts of one day, once
 * a date is picked). It loads again when `load` or `reloadKey` changes, or on
 * retry; until the new list arrives it is 'loading' and empty, so old rows
 * are never shown for a new query. `load` null means nothing is asked yet
 * (an empty, ready list). Memoize `load` (useMemo / useCallback). `update`
 * changes the loaded rows locally without loading again.
 */
export function useLoadedList<T>(load: (() => Promise<T[]>) | null, reloadKey: number, failed: string) {
  const [attempt, setAttempt] = useState(0)
  const [loaded, setLoaded] = useState<{
    source: () => Promise<T[]>
    tag: string
    state: 'ready' | 'error'
    items: T[]
    error: string
  } | null>(null)
  const tag = `${reloadKey}:${attempt}`

  useEffect(() => {
    if (load === null) return
    let cancelled = false
    const current = `${reloadKey}:${attempt}`
    load().then(
      (items) => {
        if (!cancelled) setLoaded({ source: load, tag: current, state: 'ready', items, error: '' })
      },
      (err: unknown) => {
        if (!cancelled) setLoaded({ source: load, tag: current, state: 'error', items: [], error: errorMessage(err, failed) })
      },
    )
    return () => {
      cancelled = true
    }
  }, [load, reloadKey, attempt, failed])

  const mine = load !== null && loaded !== null && loaded.source === load && loaded.tag === tag ? loaded : null
  const loadState: LoadState = load === null ? 'ready' : (mine?.state ?? 'loading')
  /**
   * Changes the loaded list in place (e.g. after moving a row elsewhere), so
   * the grid stays as it is; ignored while a load is pending or failed.
   */
  const update = (change: (items: T[]) => T[]) =>
    setLoaded((l) =>
      l !== null && l.source === load && l.tag === tag && l.state === 'ready' ? { ...l, items: change(l.items) } : l,
    )

  return {
    items: mine?.items ?? [],
    update,
    loadState,
    errorText: mine?.error || failed,
    retry: () => setAttempt((n) => n + 1),
  }
}

export type LoadedList<T> = ReturnType<typeof useLoadedList<T>>
