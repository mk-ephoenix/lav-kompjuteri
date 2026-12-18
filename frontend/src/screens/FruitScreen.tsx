import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createFruit, deleteFruit, listFruits, updateFruit } from '../api/fruits'
import { listPackaging } from '../api/packaging'
import { DataGrid, type GridColumn } from '../components/DataGrid'
import { FilterBar } from '../components/FilterBar'
import { CheckField, LookupButton, TextField } from '../components/FormFields'
import { LookupDialog } from '../components/LookupDialog'
import {
  ActionButton,
  PrintedList,
  ScreenFooter,
  ScreenGrid,
  ScreenHeader,
  StatusLine,
  ToolbarButton,
  type PrintColumn,
} from '../components/ScreenChrome'
import { BackArrowIcon } from '../components/TileIcons'
import { usePrintJob } from '../hooks/usePrintJob'
import { errorMessage, SAVE_FAILED, useRecordList } from '../hooks/useRecordList'
import type { Fruit } from '../types/fruit'
import type { Packaging } from '../types/packaging'
import { formatDecimal, parseDecimal } from '../utils/formatNumber'
import './FruitScreen.css'

// Spec: docs/screens/fruit/DESCRIPTION.md and the screenshots next to it
// (the old screen was called "Artikli").

/** The radio buttons above the grid. */
type Filter = 'all' | 'fresh' | 'frozen'

const FILTERS: { id: Filter; label: string; matches: (f: Fruit) => boolean }[] = [
  { id: 'all', label: 'Sve', matches: () => true },
  { id: 'fresh', label: 'Sveže voće', matches: (f) => !f.frozenGoods },
  { id: 'frozen', label: 'Zamrznuta roba', matches: (f) => f.frozenGoods },
]

/** Form contents; numbers stay text while typing. */
interface Draft {
  name: string
  price: string
  packagingCode: string
  frozenGoods: boolean
}

const EMPTY_DRAFT: Draft = { name: '', price: formatDecimal(0), packagingCode: '0', frozenGoods: false }

const draftFrom = (f: Fruit): Draft => ({
  name: f.name,
  // No thousands separator in the input, so it can be edited as is.
  price: f.price.toFixed(2),
  packagingCode: String(f.packagingId),
  frozenGoods: f.frozenGoods,
})

/** "Šifra ambalaže": empty counts as 0 (no packaging); otherwise digits only. */
const parsePackagingCode = (text: string): number | null => {
  const t = text.trim()
  if (t === '') return 0
  return /^\d{1,9}$/.test(t) ? Number(t) : null
}

const SAVED = 'Voće je sačuvano.'

const rowKey = (f: Fruit) => String(f.id)
const packagingKey = (p: Packaging) => String(p.id)

/** Saves "Zamrznuta roba" of one row, straight from its grid checkbox. */
type ToggleFrozen = (f: Fruit, value: boolean) => void

const buildColumns = (toggle: ToggleFrozen, disabled: boolean): GridColumn<Fruit>[] => [
  { id: 'id', label: 'ID', width: 60, value: (f) => String(f.id), sortValue: (f) => f.id },
  // No width: Naziv takes the rest of the grid's width.
  { id: 'name', label: 'Naziv', value: (f) => f.name },
  { id: 'price', label: 'Cena', width: 90, align: 'right', value: (f) => formatDecimal(f.price), sortValue: (f) => f.price },
  {
    id: 'packagingId',
    label: 'Šif.amb.',
    // Fits the label with its 🔍 and sort mark.
    width: 100,
    align: 'right',
    value: (f) => String(f.packagingId),
    sortValue: (f) => f.packagingId,
  },
  { id: 'packagingName', label: 'Ambalaža', width: 150, value: (f) => f.packagingName },
  {
    id: 'frozenGoods',
    label: 'Zamrznuta roba',
    width: 115,
    align: 'center',
    value: (f) => (f.frozenGoods ? 'Da' : 'Ne'),
    render: (f) => (
      <input
        type="checkbox"
        aria-label={`Zamrznuta roba: ${f.name}`}
        checked={f.frozenGoods}
        disabled={disabled}
        // Ticking saves this one field; it does not load the row into the form.
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => toggle(f, e.target.checked)}
      />
    ),
  },
]

const PACKAGING_COLUMNS: GridColumn<Packaging>[] = [
  { id: 'id', label: 'ID', width: 60, value: (p) => String(p.id), sortValue: (p) => p.id },
  { id: 'name', label: 'Naziv', width: 220, value: (p) => p.name },
  { id: 'weight', label: 'Tezina', width: 90, align: 'right', value: (p) => formatDecimal(p.weight), sortValue: (p) => p.weight },
]

// The "Voće" report, columns as in the old "Artikli" printout.
const PRINT_COLUMNS: PrintColumn<Fruit>[] = [
  { label: 'ID', value: (f) => String(f.id) },
  { label: 'Naziv artikla', value: (f) => f.name },
  { label: 'Cena', value: (f) => formatDecimal(f.price), numeric: true },
  { label: 'Ambalaža', value: (f) => f.packagingName },
]

const PACKAGING_PRINT_COLUMNS: PrintColumn<Packaging>[] = PACKAGING_COLUMNS.map((c) => ({
  label: c.label,
  value: c.value,
  numeric: c.align === 'right',
}))

interface FruitScreenProps {
  onBack: () => void
}

type PackagingList = { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; items: Packaging[] }

export function FruitScreen({ onBack }: FruitScreenProps) {
  // Packaging, for "Šifra ambalaže" (its name and the 🔍 list).
  const [packaging, setPackaging] = useState<PackagingList>({ state: 'loading' })
  const packagingItems = packaging.state === 'ready' ? packaging.items : []

  const list = useRecordList<Fruit, Draft>({
    load: listFruits,
    getKey: rowKey,
    emptyDraft: EMPTY_DRAFT,
    toDraft: draftFrom,
    fromDraft: (draft, editing) => {
      const name = draft.name.trim()
      const price = parseDecimal(draft.price)
      const packagingId = parsePackagingCode(draft.packagingCode)
      // Same rules and texts as the Go side (backend/fruits.go), checked here first.
      if (name === '') return 'Unesite naziv voća.'
      if (price === null || price < 0) return 'Cena mora biti broj veći ili jednak nuli.'
      if (packagingId === null) return 'Šifra ambalaže mora biti ceo broj veći ili jednak nuli.'
      if (packagingId !== 0 && packaging.state === 'ready' && !packaging.items.some((p) => p.id === packagingId)) {
        return `Ambalaža sa ID ${packagingId} ne postoji.`
      }
      return {
        id: editing?.id ?? 0,
        name,
        price,
        packagingId,
        packagingName: '',
        packagingWeight: 0,
        frozenGoods: draft.frozenGoods,
        // Not edited here: Go stores 10 for a new fruit and keeps the rate on update.
        vatRate: editing?.vatRate ?? 0,
      }
    },
    create: createFruit,
    update: updateFruit,
    remove: (f) => deleteFruit(f.id),
    messages: {
      saved: SAVED,
      deleted: 'Voće je obrisano.',
      selectFirst: 'Izaberite voće u tabeli.',
      confirmDelete: (f) => `Obrisati voće ${f.id} ${f.name}?`,
    },
  })
  const [filter, setFilter] = useState<Filter>('all')
  const [lookupOpen, setLookupOpen] = useState(false)
  const [printJob, print] = usePrintJob<ReactNode>()
  const nameRef = useRef<HTMLInputElement>(null)
  const { ready, busy, draft, setDraft, setStatus } = list

  const [packagingAttempt, setPackagingAttempt] = useState(0)
  useEffect(() => {
    let cancelled = false
    listPackaging().then(
      (items) => {
        if (!cancelled) setPackaging({ state: 'ready', items })
      },
      (err: unknown) => {
        if (!cancelled) setPackaging({ state: 'error', message: errorMessage(err, 'Ambalaža nije učitana.') })
      },
    )
    return () => {
      cancelled = true
    }
  }, [packagingAttempt])

  const matches = FILTERS.find((f) => f.id === filter)?.matches ?? (() => true)
  const filtered = list.items.filter(matches)

  const handleNew = () => {
    list.startNew()
    nameRef.current?.focus()
  }

  // A grid checkbox saves right away, so many fruits can be marked without
  // loading each one into the form.
  const toggleFrozen: ToggleFrozen = (f, frozenGoods) =>
    list.run(async () => {
      const saved = await updateFruit({ ...f, frozenGoods })
      list.replaceItem(saved)
      // Keep the form in step, without touching other unsaved edits there.
      if (list.editingKey === rowKey(saved)) setDraft((d) => ({ ...d, frozenGoods: saved.frozenGoods }))
      return SAVED
    }, SAVE_FAILED)

  const printFruits = (rows: Fruit[]) =>
    print(<PrintedList title="Voće" columns={PRINT_COLUMNS} rows={rows} getKey={rowKey} />)

  const printPackaging = (rows: Packaging[]) =>
    print(<PrintedList title="Ambalaža" columns={PACKAGING_PRINT_COLUMNS} rows={rows} getKey={packagingKey} />)

  // What "Šifra ambalaže" points at, shown next to it.
  const code = parsePackagingCode(draft.packagingCode)
  const chosen = code !== null && code !== 0 ? packagingItems.find((p) => p.id === code) : undefined
  let packagingNote = ''
  if (packaging.state === 'error') packagingNote = packaging.message
  else if (code === null) packagingNote = 'Unesite ceo broj.'
  else if (chosen) packagingNote = chosen.name
  else if (code !== 0 && packaging.state === 'ready') packagingNote = 'Nema ambalaže sa tom šifrom.'

  return (
    <div className="screen fruit">
      <ScreenHeader icon="🍎" title="Voće">
        <nav className="screen__toolbar" aria-label="Akcije">
          {/* Štampaj prints the rows the radio buttons select (Sve / Sveže voće / Zamrznuta roba);
              the grid's "Print..." prints the rows it shows, after its column searches too. */}
          <ToolbarButton icon="🖨️" label="Štampaj" disabled={!ready} onClick={() => printFruits(filtered)} />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>

      <main className="screen__main">
        <form className="fruit__form" aria-label="Voće" onSubmit={list.save}>
          <div className="fruit__panel">
            <TextField
              label="Naziv"
              value={draft.name}
              onChange={(name) => setDraft((d) => ({ ...d, name }))}
              inputRef={nameRef}
              className="fruit-field--name"
              maxLength={60}
            />
            <TextField
              label="Cena"
              value={draft.price}
              onChange={(price) => setDraft((d) => ({ ...d, price }))}
              className="fruit-field--price"
              inputMode="decimal"
              numeric
              maxLength={12}
            />
            <CheckField
              label="Zamrznuta roba"
              checked={draft.frozenGoods}
              onChange={(frozenGoods) => setDraft((d) => ({ ...d, frozenGoods }))}
              className="fruit__frozen"
            />
            <TextField
              label="Šifra ambalaže"
              value={draft.packagingCode}
              onChange={(packagingCode) => setDraft((d) => ({ ...d, packagingCode }))}
              className="fruit-field--packaging"
              inputMode="numeric"
              numeric
              maxLength={9}
              after={
                <LookupButton
                  label="Izaberi ambalažu"
                  onClick={() => setLookupOpen(true)}
                  disabled={packaging.state !== 'ready'}
                />
              }
            />
            <p className={`fruit__packaging-name${chosen ? '' : ' is-note'}`} aria-live="polite">
              {packagingNote}
              {packaging.state === 'error' && (
                <button type="button" className="fruit__retry" onClick={() => setPackagingAttempt((n) => n + 1)}>
                  Pokušaj ponovo
                </button>
              )}
            </p>
          </div>

          <div className="screen__actions">
            <ActionButton icon="📄" label="Novi" onClick={handleNew} disabled={busy || !ready} />
            <ActionButton icon="✔" label="Snimi" type="submit" primary disabled={busy || !ready} />
            <ActionButton icon="✖" label="Briši" onClick={list.remove} danger disabled={busy || !ready} />
            <StatusLine status={list.status} />
          </div>
        </form>

        <FilterBar options={FILTERS} value={filter} onChange={setFilter} />

        <ScreenGrid loadState={list.loadState} errorText="Voće nije učitano." onRetry={list.retryLoad}>
          <DataGrid
            label="Voće"
            columns={buildColumns(toggleFrozen, busy)}
            rows={filtered}
            getRowKey={rowKey}
            selectedKey={list.editingKey}
            onSelect={list.selectRecord}
            exportName="voce"
            xmlNames={{ root: 'fruits', row: 'fruit' }}
            onPrint={printFruits}
            onMessage={(kind, text) => setStatus({ kind, text })}
          />
        </ScreenGrid>
      </main>

      <ScreenFooter />

      {lookupOpen && (
        <LookupDialog
          title="Ambalaža"
          icon="📦"
          columns={PACKAGING_COLUMNS}
          rows={packagingItems}
          getRowKey={packagingKey}
          initialKey={chosen ? packagingKey(chosen) : null}
          onPick={(p) => {
            setDraft((d) => ({ ...d, packagingCode: String(p.id) }))
            setLookupOpen(false)
          }}
          onClose={() => setLookupOpen(false)}
          exportName="ambalaza"
          xmlNames={{ root: 'packaging', row: 'item' }}
          onPrint={printPackaging}
        />
      )}

      {/* Printed instead of the screen (see @media print in ScreenChrome.css). */}
      <section className="screen__print">{printJob}</section>
    </div>
  )
}
