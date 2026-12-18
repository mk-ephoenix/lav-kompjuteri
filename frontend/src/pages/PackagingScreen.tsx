import { useId, useRef, useState, type Ref } from 'react'
import { createPackaging, deletePackaging, listPackaging, updatePackaging } from '../api/packaging'
import { DataGrid, type GridColumn } from '../components/DataGrid'
import {
  ActionButton,
  ScreenFooter,
  ScreenGrid,
  PrintedList,
  ScreenHeader,
  StatusLine,
  type PrintColumn,
  ToolbarButton,
} from '../components/ScreenChrome'
import { BackArrowIcon, CrateIcon } from '../components/TileIcons'
import { usePrintJob } from '../hooks/usePrintJob'
import { SAVE_FAILED, useRecordList } from '../hooks/useRecordList'
import type { Packaging } from '../types/packaging'
import { formatDecimal, parseDecimal } from '../utils/formatNumber'
import './PackagingScreen.css'

// Spec: docs/screens/packaging/DESCRIPTION.md and the screenshots next to it.
// Labels are spelled as in the spec (no diacritics in "Tezina" and
// "Stara ambalaza", like the old app).

/** The radio buttons above the grid. */
type Filter = 'all' | 'crates' | 'frozen'

const FILTERS: { id: Filter; label: string; matches: (p: Packaging) => boolean }[] = [
  { id: 'all', label: 'Sve', matches: () => true },
  // Assumption: everything that is not frozen-goods packaging counts as a crate.
  { id: 'crates', label: 'Gajbe', matches: (p) => !p.frozenGoods },
  { id: 'frozen', label: 'Ambalaža zamrznute robe', matches: (p) => p.frozenGoods },
]

/** Form contents; the weight stays text while typing. */
interface Draft {
  name: string
  weight: string
  frozenGoods: boolean
  oldPackaging: boolean
}

const EMPTY_DRAFT: Draft = { name: '', weight: formatDecimal(0), frozenGoods: false, oldPackaging: false }

const draftFrom = (p: Packaging): Draft => ({
  name: p.name,
  // No thousands separator in the input, so "1200.00" can be edited as is.
  weight: p.weight.toFixed(2),
  frozenGoods: p.frozenGoods,
  oldPackaging: p.oldPackaging,
})

/** The two yes/no fields, which can be ticked right in the grid. */
type Flag = 'frozenGoods' | 'oldPackaging'

/** Saves one yes/no field of one row, straight from its grid checkbox. */
type ToggleFlag = (p: Packaging, flag: Flag, value: boolean) => void

const SAVED = 'Ambalaža je sačuvana.'

const flagCell = (p: Packaging, flag: Flag, label: string, toggle: ToggleFlag, disabled: boolean) => (
  <input
    type="checkbox"
    aria-label={`${label}: ${p.name}`}
    checked={p[flag]}
    disabled={disabled}
    // Ticking saves this one field; it does not load the row into the form.
    onClick={(e) => e.stopPropagation()}
    onChange={(e) => toggle(p, flag, e.target.checked)}
  />
)

const buildColumns = (toggle: ToggleFlag, disabled: boolean): GridColumn<Packaging>[] => [
  { id: 'id', label: 'ID', width: 60, value: (p) => String(p.id), sortValue: (p) => p.id },
  // No width: Naziv takes the rest of the grid's width.
  { id: 'name', label: 'Naziv', value: (p) => p.name },
  {
    id: 'weight',
    label: 'Tezina',
    width: 110,
    align: 'right',
    value: (p) => formatDecimal(p.weight),
    sortValue: (p) => p.weight,
  },
  {
    id: 'frozenGoods',
    label: 'Zamrznuta roba',
    width: 100,
    align: 'center',
    value: (p) => (p.frozenGoods ? 'Da' : 'Ne'),
    render: (p) => flagCell(p, 'frozenGoods', 'Zamrznuta roba', toggle, disabled),
  },
  {
    id: 'oldPackaging',
    label: 'Stara ambalaza',
    width: 100,
    align: 'center',
    value: (p) => (p.oldPackaging ? 'Da' : 'Ne'),
    render: (p) => flagCell(p, 'oldPackaging', 'Stara ambalaza', toggle, disabled),
  },
]

const rowKey = (p: Packaging) => String(p.id)

// The "Ambalaža" report; the two flags are not printed (as in the old app).
const PRINT_COLUMNS: PrintColumn<Packaging>[] = [
  { label: 'ID', value: (p) => String(p.id) },
  { label: 'Naziv', value: (p) => p.name },
  { label: 'Tezina', value: (p) => formatDecimal(p.weight), numeric: true },
]

interface PackagingScreenProps {
  onBack: () => void
}

export function PackagingScreen({ onBack }: PackagingScreenProps) {
  const list = useRecordList<Packaging, Draft>({
    load: listPackaging,
    getKey: rowKey,
    emptyDraft: EMPTY_DRAFT,
    toDraft: draftFrom,
    fromDraft: (draft, editing) => {
      const name = draft.name.trim()
      const weight = parseDecimal(draft.weight)
      // Same rules and texts as the Go side (backend/packaging.go), checked here first.
      if (name === '') return 'Unesite naziv ambalaže.'
      if (weight === null || weight < 0) return 'Težina mora biti broj veći ili jednak nuli.'
      return {
        id: editing?.id ?? 0,
        name,
        weight,
        frozenGoods: draft.frozenGoods,
        oldPackaging: draft.oldPackaging,
      }
    },
    create: createPackaging,
    update: updatePackaging,
    remove: (p) => deletePackaging(p.id),
    messages: {
      saved: SAVED,
      deleted: 'Ambalaža je obrisana.',
      selectFirst: 'Izaberite ambalažu u tabeli.',
      confirmDelete: (p) => `Obrisati ambalažu ${p.id} ${p.name}?`,
    },
  })
  const [filter, setFilter] = useState<Filter>('all')
  const [printRows, print] = usePrintJob<Packaging[]>()
  const nameRef = useRef<HTMLInputElement>(null)
  const filterName = useId()
  const { ready, busy, draft, setDraft } = list

  const matches = FILTERS.find((f) => f.id === filter)?.matches ?? (() => true)
  const filtered = list.items.filter(matches)

  const handleNew = () => {
    list.startNew()
    nameRef.current?.focus()
  }

  // A grid checkbox saves right away, so many rows can be marked (e.g. as old
  // packaging) without loading each one into the form.
  const toggleFlag: ToggleFlag = (p, flag, value) =>
    list.run(async () => {
      const saved = await updatePackaging({ ...p, [flag]: value })
      list.replaceItem(saved)
      // Keep the form in step, without touching other unsaved edits there.
      if (list.editingKey === rowKey(saved)) setDraft((d) => ({ ...d, [flag]: saved[flag] }))
      return SAVED
    }, SAVE_FAILED)

  const columns = buildColumns(toggleFlag, busy)

  return (
    <div className="screen packaging">
      <ScreenHeader icon={<CrateIcon />} title="Ambalaža">
        <nav className="screen__toolbar" aria-label="Akcije">
          {/* Štampaj prints the rows the radio buttons select (Sve / Gajbe / Ambalaža zamrznute robe);
              the grid's "Print..." prints the rows it shows, after its column searches too. */}
          <ToolbarButton icon="🖨️" label="Štampaj" disabled={!ready} onClick={() => print(filtered)} />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>

      <main className="screen__main">
        <form className="packaging__form" aria-label="Ambalaža" onSubmit={list.save}>
          <div className="packaging__panel">
            <TextField
              label="Naziv"
              value={draft.name}
              onChange={(name) => setDraft((d) => ({ ...d, name }))}
              inputRef={nameRef}
              className="packaging-field--name"
              maxLength={60}
            />
            <TextField
              label="Tezina"
              value={draft.weight}
              onChange={(weight) => setDraft((d) => ({ ...d, weight }))}
              className="packaging-field--weight"
              inputMode="decimal"
              maxLength={12}
            />
            <CheckField
              label="Zamrznuta roba"
              checked={draft.frozenGoods}
              onChange={(frozenGoods) => setDraft((d) => ({ ...d, frozenGoods }))}
            />
            <CheckField
              label="Stara ambalaza"
              checked={draft.oldPackaging}
              onChange={(oldPackaging) => setDraft((d) => ({ ...d, oldPackaging }))}
            />
          </div>

          <div className="screen__actions">
            <ActionButton icon="📄" label="Novi" onClick={handleNew} disabled={busy || !ready} />
            <ActionButton icon="✔" label="Snimi" type="submit" primary disabled={busy || !ready} />
            <ActionButton icon="✖" label="Briši" onClick={list.remove} danger disabled={busy || !ready} />
            <StatusLine status={list.status} />
          </div>
        </form>

        <fieldset className="packaging__filters">
          <legend className="visually-hidden">Prikaz</legend>
          {FILTERS.map((f) => (
            <label key={f.id}>
              <input
                type="radio"
                name={filterName}
                value={f.id}
                checked={filter === f.id}
                onChange={() => setFilter(f.id)}
              />
              {f.label}
            </label>
          ))}
        </fieldset>

        <ScreenGrid loadState={list.loadState} errorText="Ambalaža nije učitana." onRetry={list.retryLoad}>
          <DataGrid
            label="Ambalaža"
            columns={columns}
            rows={filtered}
            getRowKey={rowKey}
            selectedKey={list.editingKey}
            onSelect={list.selectRecord}
            exportName="ambalaza"
            xmlNames={{ root: 'packaging', row: 'item' }}
            onPrint={print}
            onMessage={(kind, text) => list.setStatus({ kind, text })}
          />
        </ScreenGrid>
      </main>

      <ScreenFooter />

      {/* Printed instead of the screen (see @media print in ScreenChrome.css). */}
      <section className="screen__print">{printRows && (
          <PrintedList title="Ambalaža" columns={PRINT_COLUMNS} rows={printRows} getKey={rowKey} />
        )}</section>
    </div>
  )
}

interface TextFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  className?: string
  inputRef?: Ref<HTMLInputElement>
  inputMode?: 'decimal'
  maxLength?: number
}

function TextField({ label, value, onChange, className, inputRef, inputMode, maxLength }: TextFieldProps) {
  const id = useId()
  return (
    <div className={`packaging-field${className ? ` ${className}` : ''}`}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        inputMode={inputMode}
        maxLength={maxLength}
        autoComplete="off"
      />
    </div>
  )
}

function CheckField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="packaging-check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  )
}
