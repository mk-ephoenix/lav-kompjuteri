import { useEffect, useState } from 'react'
import { listSuppliers } from '../../api/suppliers'
import { errorMessage } from '../../hooks/useRecordList'
import type { Supplier } from '../../types/supplier'

export type SupplierList = { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; items: Supplier[] }

/** The suppliers, for "Šifra dobavljača" (the name shown next to it and the 🔍 list). */
export function useSuppliers() {
  const [suppliers, setSuppliers] = useState<SupplierList>({ state: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    listSuppliers().then(
      (items) => {
        if (!cancelled) setSuppliers({ state: 'ready', items })
      },
      (err: unknown) => {
        if (!cancelled) setSuppliers({ state: 'error', message: errorMessage(err, 'Dobavljači nisu učitani.') })
      },
    )
    return () => {
      cancelled = true
    }
  }, [attempt])

  const items = suppliers.state === 'ready' ? suppliers.items : []
  return {
    suppliers,
    items,
    find: (code: string) => items.find((s) => s.code === code.trim()) ?? null,
    retry: () => {
      setSuppliers({ state: 'loading' })
      setAttempt((n) => n + 1)
    },
  }
}

export type Suppliers = ReturnType<typeof useSuppliers>
