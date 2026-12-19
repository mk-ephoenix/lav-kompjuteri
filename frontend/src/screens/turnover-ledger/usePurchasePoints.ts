import { useEffect, useState } from 'react'
import { listPurchasePoints } from '../../api/purchasePoints'
import type { PurchasePoint } from '../../types/purchasePoint'

export type PurchasePointList = { state: 'loading' } | { state: 'error' } | { state: 'ready'; items: PurchasePoint[] }

/** The purchase points for "Otkupno mesto" (whose ledger is shown), by Sifra. */
export function usePurchasePoints() {
  const [points, setPoints] = useState<PurchasePointList>({ state: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    listPurchasePoints().then(
      (items) => {
        if (!cancelled) setPoints({ state: 'ready', items })
      },
      () => {
        if (!cancelled) setPoints({ state: 'error' })
      },
    )
    return () => {
      cancelled = true
    }
  }, [attempt])

  return {
    points,
    items: points.state === 'ready' ? points.items : [],
    retry: () => {
      setPoints({ state: 'loading' })
      setAttempt((n) => n + 1)
    },
  }
}
