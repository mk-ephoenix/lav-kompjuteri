import { useEffect, useMemo, useRef, useState } from 'react'
import { createFreezing, deleteFreezing, listFreezings, nextFreezingNumber, updateFreezing } from '../../api/freezing'
import { errorMessage, useRecordList } from '../../hooks/useRecordList'
import type { Freezing } from '../../types/freezing'
import { toIsoDate } from '../../utils/formatDate'
import { freezingKey } from './columns'
import { draftFrom, freezingFromDraft, freshDraft, type FreezingDraft } from './draft'

// The "Unos zamrzavanja" form on top of useRecordList. Its list is every
// freezing, which is also the "Listanje zamrzavanja" grid, so a save shows
// there at once.

const byNumberDesc = (a: Freezing, b: Freezing) => b.number - a.number

export function useFreezingForm() {
  // The day the screen was opened: "Datum uključenja" of a new freezing.
  const [today] = useState(() => toIsoDate(new Date()))
  // The stored freezings, for the unique-number check when saving.
  const stored = useRef<readonly Freezing[]>([])
  // Bumped whenever the form gets new contents from outside (a loaded
  // freezing, Novo zamrzavanje): the date fields are remounted with it, so
  // half-typed text never stays over the new value. (A save only succeeds
  // when both dates are whole, so it needs no remount.)
  const [generation, setGeneration] = useState(0)
  const nextGeneration = () => setGeneration((n) => n + 1)

  const list = useRecordList<Freezing, FreezingDraft>({
    load: listFreezings,
    getKey: freezingKey,
    emptyDraft: freshDraft(today),
    toDraft: draftFrom,
    fromDraft: (d, editing) => freezingFromDraft(d, editing, stored.current),
    create: createFreezing,
    update: (f) => updateFreezing(f),
    remove: (f) => deleteFreezing(f.id),
    insertNew: 'first',
    messages: {
      saved: 'Zamrzavanje je sačuvano.',
      deleted: 'Zamrzavanje je obrisano.',
      selectFirst: 'Izaberite zamrzavanje u tabeli.',
      confirmDelete: (f) => `Obrisati zamrzavanje ${f.number}?`,
    },
  })
  const { ready, setDraft, setStatus } = list
  const isNew = list.editingKey === null

  useEffect(() => {
    stored.current = list.items
  }, [list.items])

  // A new freezing gets the next free "Broj zamrzavanja". Bumped by Novo zamrzavanje.
  const [proposal, setProposal] = useState(0)
  useEffect(() => {
    if (!ready || !isNew) return
    let cancelled = false
    nextFreezingNumber().then(
      (n) => {
        // Only into an empty field: never over what the user typed.
        if (!cancelled) setDraft((d) => (d.number === '' ? { ...d, number: String(n) } : d))
      },
      (err: unknown) => {
        if (!cancelled) setStatus({ kind: 'error', text: errorMessage(err, 'Broj zamrzavanja nije predložen.') })
      },
    )
    return () => {
      cancelled = true
    }
    // setDraft / setStatus are state setters (stable).
  }, [ready, isNew, proposal, setDraft, setStatus])

  /** Novo zamrzavanje: an empty form, today's date, the next number. */
  const startNew = () => {
    list.startNew(freshDraft(today))
    nextGeneration()
    setProposal((n) => n + 1)
  }

  /** Loads a freezing into the form (ignored while a save runs). */
  const selectRecord = (f: Freezing) => {
    if (list.busy) return
    list.selectRecord(f)
    nextGeneration()
  }

  // Newest first, also after changing a freezing's number.
  const items = useMemo(() => [...list.items].sort(byNumberDesc), [list.items])

  /** The saved freezing in the form (pallets can be added to it); null for a new one. */
  const saved = list.current

  return { list, items, saved, startNew, selectRecord, generation }
}

export type FreezingForm = ReturnType<typeof useFreezingForm>
