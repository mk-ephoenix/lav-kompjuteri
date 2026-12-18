import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { saveSetting } from '../../api/app'
import { listFruits } from '../../api/fruits'
import { createPallet, nextPalletNumber, updatePallet } from '../../api/pallets'
import type { Status } from '../../components/ScreenChrome'
import type { LoadedList } from '../../hooks/useLoadedList'
import { useLoadedList } from '../../hooks/useLoadedList'
import { errorMessage, SAVE_FAILED } from '../../hooks/useRecordList'
import type { Setting } from '../../types/app'
import type { Pallet } from '../../types/pallet'
import { parseIsoDate, toIsoDate } from '../../utils/formatDate'
import { parseDecimal } from '../../utils/formatNumber'
import { byPalletNewestFirst, fruitPrefix, frozenMessage } from './pallets'
import { NUMBER_BY_FRUIT_KEY, NUMBER_PREFIX_KEY, settingValue } from './settings'

// The left panel of "Unos podataka": the pallet sheet being made or the one
// opened from the list (docs/screens/pallet-forming, "Left panel").

export const FRUITS_FAILED = 'Voće nije učitano.'
const NUMBER_FAILED = 'Broj paletnog lista nije predložen.'
const PREFIX_MISSING = 'Unesite početni tekst broja paletnog lista u Podešavanju.'
const NUMBER_MAX = 20

/** The panel's fields as typed; fruitId 0 = the first fruit by name. */
export interface PalletDraft {
  fruitId: number
  number: string
  date: string
  palletWeight: string
}

const freshDraft = (today: string, fruitId: number): PalletDraft => ({ fruitId, number: '', date: today, palletWeight: '0.00' })

const draftFrom = (p: Pallet): PalletDraft => ({
  fruitId: p.fruitId,
  number: p.number,
  date: p.date,
  palletWeight: p.palletWeight.toFixed(2),
})

const byName = new Intl.Collator('sr-Latn', { numeric: true, sensitivity: 'base' })

/** Replaces or adds a setting in the loaded list. */
const upsert = (items: Setting[], saved: Setting) => [...items.filter((s) => s.key !== saved.key), saved]

export function usePalletEntry(pallets: LoadedList<Pallet>, settings: LoadedList<Setting>) {
  const fruitList = useLoadedList(listFruits, 0, FRUITS_FAILED)
  const fruits = useMemo(() => [...fruitList.items].sort((a, b) => byName.compare(a.name, b.name)), [fruitList.items])
  const [today] = useState(() => toIsoDate(new Date()))
  const [draft, setDraft] = useState<PalletDraft>(() => freshDraft(today, 0))
  // The created sheet, or the one opened from the list; null while making a new one.
  const [open, setOpen] = useState<Pallet | null>(null)
  const [status, setStatus] = useState<Status | null>(null)
  const [busy, setBusy] = useState(false)
  // Bumped when the panel gets new contents from outside: the date field is
  // remounted, so half-typed text never stays over the new value.
  const [generation, setGeneration] = useState(0)
  // Bumped by Novi paletni list: the number is proposed again.
  const [proposal, setProposal] = useState(0)
  // The checkbox as the user last set it (null = as stored in the settings).
  const [byFruitChoice, setByFruitChoice] = useState<boolean | null>(null)

  const isNew = open === null
  // The panel's fruit: what the dropdown shows (for a created sheet, maybe not saved yet).
  const draftFruitId = isNew ? draft.fruitId || fruits[0]?.id || 0 : draft.fruitId
  // The fruit the grids offer: a created sheet's saved fruit, else the panel's.
  const fruitId = open?.fruitId ?? draftFruitId
  const frozen = open !== null && open.freezingId !== 0
  const frozenText = open !== null && frozen ? frozenMessage(open, 'menjati') : undefined
  const fruitName = fruits.find((f) => f.id === fruitId)?.name ?? ''
  const settingsReady = settings.loadState !== 'loading'
  const byFruit = byFruitChoice ?? settingValue(settings.items, NUMBER_BY_FRUIT_KEY, '1') !== '0'
  const prefixSetting = settingValue(settings.items, NUMBER_PREFIX_KEY, 'SK')

  // A new sheet's number follows the fruit or the checkbox: the prefix, then
  // the next free number for it (asked from Go). Stops once the sheet exists.
  useEffect(() => {
    if (!isNew || !settingsReady) return
    const prefix = byFruit ? fruitPrefix(fruitName) : prefixSetting.trim()
    if (prefix === '' && byFruit) return
    let cancelled = false
    // Unticked with no "Početni tekst" in Podešavanje: no number can be
    // proposed, so the field is emptied and the user is told where to set it.
    const request = prefix === '' ? Promise.reject(new Error(PREFIX_MISSING)) : nextPalletNumber(prefix)
    request.then(
      (number) => {
        if (!cancelled) setDraft((d) => ({ ...d, number }))
      },
      (err: unknown) => {
        if (cancelled) return
        if (prefix === '') setDraft((d) => ({ ...d, number: '' }))
        setStatus({ kind: 'error', text: errorMessage(err, NUMBER_FAILED) })
      },
    )
    return () => {
      cancelled = true
    }
  }, [isNew, settingsReady, byFruit, fruitName, prefixSetting, proposal])

  const setFruit = (id: number) => setDraft((d) => ({ ...d, fruitId: id }))

  /** The checkbox: saved in the settings at once; on failure it goes back. */
  const setByFruit = (checked: boolean) => {
    setByFruitChoice(checked)
    saveSetting(NUMBER_BY_FRUIT_KEY, checked ? '1' : '0').then(
      (saved) => settings.update((items) => upsert(items, saved)),
      (err: unknown) => {
        setByFruitChoice(!checked)
        setStatus({ kind: 'error', text: errorMessage(err, SAVE_FAILED) })
      },
    )
  }

  /** The sheet to save, or the first problem (spec: "Kreiraj paletni list"). */
  const palletFromDraft = (): Pallet | string => {
    if (draftFruitId === 0) return 'Izaberite vrstu voća.'
    const number = draft.number.trim()
    if (number === '') return 'Unesite broj paletnog lista.'
    if (pallets.items.some((p) => p.id !== open?.id && p.number.toUpperCase() === number.toUpperCase()))
      return `Paletni list sa brojem ${number} već postoji.`
    if (!parseIsoDate(draft.date)) return 'Unesite ispravan datum.'
    const weight = draft.palletWeight.trim() === '' ? 0 : parseDecimal(draft.palletWeight)
    if (weight === null) return 'Težina palete mora biti broj veći ili jednak nuli.'
    return {
      id: open?.id ?? 0,
      number,
      date: draft.date,
      fruitId: draftFruitId,
      fruitName: '',
      palletWeight: Math.round(weight * 100) / 100,
      netMass: 0,
      packagingMass: 0,
      gross: 0,
      crates: 0,
      freezingId: 0,
      freezingNumber: 0,
    }
  }

  /**
   * Kreiraj paletni list for a new sheet, Snimi paletni list for a created one
   * (also Enter in a field). A saved fruit change reloads the free notes.
   */
  const save = async (e?: FormEvent) => {
    e?.preventDefault()
    if (busy || frozen) return
    const pallet = palletFromDraft()
    if (typeof pallet === 'string') {
      setStatus({ kind: 'error', text: pallet })
      return
    }
    setBusy(true)
    try {
      const saved = open === null ? await createPallet(pallet) : await updatePallet(pallet)
      setOpen(saved)
      setDraft(draftFrom(saved))
      setGeneration((n) => n + 1)
      pallets.update((items) => [...items.filter((p) => p.id !== saved.id), saved].sort(byPalletNewestFirst))
      setStatus({ kind: 'info', text: 'Paletni list je sačuvan.' })
    } catch (err) {
      setStatus({ kind: 'error', text: errorMessage(err, SAVE_FAILED) })
    } finally {
      setBusy(false)
    }
  }

  /** Novi paletni list: an empty panel, the same fruit, today, 0.00, the number proposed again. */
  const startNew = () => {
    if (busy) return
    setOpen(null)
    setDraft((d) => freshDraft(today, open?.fruitId ?? d.fruitId))
    setGeneration((n) => n + 1)
    setProposal((n) => n + 1)
    setStatus(null)
  }

  /** Opens a sheet from the list: its fields in the panel, its items on the right. */
  const openPallet = (p: Pallet) => {
    if (busy) return
    setOpen(p)
    setDraft(draftFrom(p))
    setGeneration((n) => n + 1)
    setStatus(null)
  }

  /** The open sheet changed (its items, so its masses): shown here and in the list. */
  const palletChanged = (p: Pallet) => {
    setOpen((current) => (current?.id === p.id ? p : current))
    pallets.update((items) => items.map((x) => (x.id === p.id ? p : x)))
  }

  return {
    fruits,
    fruitsLoadState: fruitList.loadState,
    retryFruits: fruitList.retry,
    fruitId,
    draftFruitId,
    frozenText,
    draft,
    setDraft,
    numberMax: NUMBER_MAX,
    byFruit,
    setByFruit,
    setFruit,
    open,
    status,
    setStatus,
    busy,
    generation,
    save,
    startNew,
    openPallet,
    palletChanged,
  }
}

export type PalletEntry = ReturnType<typeof usePalletEntry>
