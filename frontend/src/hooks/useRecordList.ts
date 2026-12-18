import { useEffect, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import type { Status } from '../components/ScreenChrome'

// The list + form logic every module screen shares (docs/screens/COMMON.md:
// "Action Buttons", "Selecting a Record", grid "States"). A screen gives the
// bindings, how a record becomes form contents and back, and its messages;
// it keeps its own layout, columns and printouts.

export type LoadState = 'loading' | 'ready' | 'error'

export interface RecordListOptions<T, D> {
  /**
   * Loads all records, in the screen's default order. Pass the api function
   * itself (e.g. `listPackaging`), not a new arrow function each render:
   * the list reloads whenever `load` changes.
   */
  load: () => Promise<T[]>
  /** The record's key in the grid (its code or ID, as a string). */
  getKey: (record: T) => string
  /** Form contents after Novi and after Briši. */
  emptyDraft: D
  /** Form contents for a record loaded from the grid or just saved. */
  toDraft: (record: T) => D
  /**
   * The record to save from the form, or the first validation message
   * (checked in the order the screen's description gives). `editing` is the
   * record loaded into the form, null after Novi.
   */
  fromDraft: (draft: D, editing: T | null) => T | string
  create: (record: T) => Promise<T>
  /** Saves `record` over `editing` (the stored version, e.g. its old code). */
  update: (record: T, editing: T) => Promise<T>
  remove: (record: T) => Promise<void>
  /** Where a new record goes in the list: 'last' (default) or 'first' (newest-first lists). */
  insertNew?: 'first' | 'last'
  messages: {
    /** e.g. "Ambalaža je sačuvana." */
    saved: string
    /** e.g. "Ambalaža je obrisana." */
    deleted: string
    /** Briši with nothing loaded, e.g. "Izaberite ambalažu u tabeli." */
    selectFirst: string
    /** e.g. (p) => `Obrisati ambalažu ${p.id} ${p.name}?` */
    confirmDelete: (record: T) => string
  }
  /** Runs after a save, e.g. to carry other per-row state over to a changed key. */
  onSaved?: (saved: T, previous: T | null) => void
  /** Runs after a delete. */
  onDeleted?: (deleted: T) => void
}

export const SAVE_FAILED = 'Čuvanje nije uspelo.'
export const DELETE_FAILED = 'Brisanje nije uspelo.'

/** The Serbian message of a rejected binding call, or `fallback`. */
export const errorMessage = (err: unknown, fallback: string) =>
  err instanceof Error && err.message ? err.message : fallback

export function useRecordList<T, D>(options: RecordListOptions<T, D>) {
  const { load, getKey, emptyDraft, toDraft, fromDraft, messages } = options
  // The list belongs to the load (and attempt) that produced it, so when `load`
  // changes (e.g. another receipt note) the old rows are never shown, edited
  // or printed: until the new list arrives the hook is 'loading' and empty.
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [loaded, setLoaded] = useState<{
    source: () => Promise<T[]>
    attempt: number
    state: 'ready' | 'error'
    items: T[]
  } | null>(null)
  // Key of the record loaded into the form; null while entering a new one.
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [draft, setDraft] = useState<D>(emptyDraft)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<Status | null>(null)

  useEffect(() => {
    let cancelled = false
    load().then(
      (list) => {
        if (!cancelled) setLoaded({ source: load, attempt: loadAttempt, state: 'ready', items: list })
      },
      () => {
        if (!cancelled) setLoaded({ source: load, attempt: loadAttempt, state: 'error', items: [] })
      },
    )
    return () => {
      cancelled = true
    }
  }, [load, loadAttempt])

  // The load in use now, read by saves/deletes that finish later.
  const latestLoad = useRef(load)
  useEffect(() => {
    latestLoad.current = load
  }, [load])
  /** Whether the list switched (another `load`) since `source` was current. */
  const switched = (source: () => Promise<T[]>) => latestLoad.current !== source

  const mine = loaded !== null && loaded.source === load && loaded.attempt === loadAttempt ? loaded : null
  const loadState: LoadState = mine?.state ?? 'loading'
  const items = mine?.items ?? []
  const ready = loadState === 'ready'
  /** The record loaded into the form: Briši and per-record printouts act on it. */
  const current = items.find((r) => getKey(r) === editingKey) ?? null

  /**
   * Changes the list, but only if it still belongs to the load current when
   * the change started: a save that finishes after switching lists is dropped.
   */
  const setItems = (change: (list: T[]) => T[]) => {
    const source = load
    setLoaded((l) => (l !== null && l.source === source ? { ...l, items: change(l.items) } : l))
  }

  const retryLoad = () => setLoadAttempt((n) => n + 1)

  /** Replaces the record with the same key in the list (e.g. after saving one field from the grid). */
  const replaceItem = (saved: T, oldKey = getKey(saved)) =>
    setItems((list) => list.map((r) => (getKey(r) === oldKey ? saved : r)))

  /**
   * Runs one save/delete: buttons are disabled meanwhile, and the status line
   * shows the message `task` returns, or the error (`fallback` if it has none).
   */
  const run = async (task: () => Promise<string>, fallback: string) => {
    if (busy) return
    setBusy(true)
    try {
      setStatus({ kind: 'info', text: await task() })
    } catch (err) {
      setStatus({ kind: 'error', text: errorMessage(err, fallback) })
    } finally {
      setBusy(false)
    }
  }

  /**
   * Takes a record deleted elsewhere on the screen out of the list (the form
   * is left alone; call startNew if it showed that record).
   */
  const removeItem = (key: string) => setItems((list) => list.filter((r) => getKey(r) !== key))

  /** Grid click / ↑↓: loads the record into the form. */
  const selectRecord = (record: T) => {
    // A save/delete in flight sets the form itself when it finishes.
    if (busy) return
    setEditingKey(getKey(record))
    setDraft(toDraft(record))
    setStatus(null)
  }

  /**
   * Novi: clears the form (or fills it with `draft`, e.g. a proposed code).
   * The form is rendered when this returns, so the caller can focus a field.
   */
  const startNew = (draft: D = emptyDraft) => {
    flushSync(() => {
      setEditingKey(null)
      setDraft(draft)
      setStatus(null)
    })
  }

  /** Snimi (also Enter in the form): validates, then creates or updates. */
  const save = (e?: FormEvent) => {
    e?.preventDefault()
    if (busy || !ready) return
    const record = fromDraft(draft, current)
    if (typeof record === 'string') {
      setStatus({ kind: 'error', text: record })
      return
    }
    const previous = current
    const source = load
    return run(async () => {
      const saved = previous === null ? await options.create(record) : await options.update(record, previous)
      // Saved, but the screen moved on to another list: leave its form alone.
      if (switched(source)) return messages.saved
      if (previous === null) {
        setItems((list) => (options.insertNew === 'first' ? [saved, ...list] : [...list, saved]))
      } else {
        replaceItem(saved, getKey(previous))
      }
      setEditingKey(getKey(saved))
      setDraft(toDraft(saved))
      options.onSaved?.(saved, previous)
      return messages.saved
    }, SAVE_FAILED)
  }

  /** Briši: deletes the record loaded into the form, after confirmation. */
  const remove = () => {
    if (busy) return
    const target = current
    if (!target) {
      setStatus({ kind: 'error', text: messages.selectFirst })
      return
    }
    if (!window.confirm(messages.confirmDelete(target))) return
    const source = load
    return run(async () => {
      await options.remove(target)
      if (switched(source)) return messages.deleted
      setItems((list) => list.filter((r) => getKey(r) !== getKey(target)))
      setEditingKey(null)
      setDraft(emptyDraft)
      options.onDeleted?.(target)
      return messages.deleted
    }, DELETE_FAILED)
  }

  return {
    items,
    loadState,
    ready,
    retryLoad,
    editingKey,
    current,
    draft,
    setDraft,
    busy,
    status,
    setStatus,
    selectRecord,
    startNew,
    save,
    remove,
    replaceItem,
    removeItem,
    run,
  }
}

/** What useRecordList returns, for screens that pass it to a sub-component. */
export type RecordList<T, D> = ReturnType<typeof useRecordList<T, D>>
