import { useEffect, useId, useRef, useState, type FormEvent, type Ref } from 'react'
import { flushSync } from 'react-dom'
import { createPackaging, deletePackaging, listPackaging, updatePackaging } from '../api/packaging'
import { DataGrid, type GridColumn } from '../components/DataGrid'
import {
  ActionButton,
  ScreenFooter,
  ScreenHeader,
  StatusLine,
  ToolbarButton,
  type Status,
} from '../components/ScreenChrome'
import { BackArrowIcon, CrateIcon } from '../components/TileIcons'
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

interface PackagingScreenProps {
  onBack: () => void
}

export function PackagingScreen({ onBack }: PackagingScreenProps) {
  const [items, setItems] = useState<Packaging[]>([])
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [filter, setFilter] = useState<Filter>('all')
  // Row loaded into the form (click, ↑/↓, like Dobavljači); null while entering a new one.
  const [editingId, setEditingId] = useState<number | null>(null)
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<Status | null>(null)
  const [printRows, setPrintRows] = useState<Packaging[] | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const filterName = useId()

  useEffect(() => {
    let cancelled = false
    listPackaging().then(
      (list) => {
        if (cancelled) return
        setItems(list)
        setLoadState('ready')
      },
      () => {
        if (!cancelled) setLoadState('error')
      },
    )
    return () => {
      cancelled = true
    }
  }, [loadAttempt])

  // After printing, forget the rows so Ctrl+P prints the screen again.
  useEffect(() => {
    const clear = () => setPrintRows(null)
    window.addEventListener('afterprint', clear)
    return () => window.removeEventListener('afterprint', clear)
  }, [])

  const ready = loadState === 'ready'
  const matches = FILTERS.find((f) => f.id === filter)?.matches ?? (() => true)
  const filtered = items.filter(matches)

  const retryLoad = () => {
    setLoadState('loading')
    setLoadAttempt((n) => n + 1)
  }

  const selectRow = (p: Packaging) => {
    // A save/delete in flight sets the form itself when it finishes.
    if (busy) return
    setEditingId(p.id)
    setDraft(draftFrom(p))
    setStatus(null)
  }

  const handleNew = () => {
    flushSync(() => {
      setEditingId(null)
      setDraft(EMPTY_DRAFT)
      setStatus(null)
    })
    nameRef.current?.focus()
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (busy || !ready) return
    const name = draft.name.trim()
    const weight = parseDecimal(draft.weight)
    // Same rules and texts as the Go side (backend/packaging.go), checked here first.
    if (name === '') {
      setStatus({ kind: 'error', text: 'Unesite naziv ambalaže.' })
      return
    }
    if (weight === null || weight < 0) {
      setStatus({ kind: 'error', text: 'Težina mora biti broj veći ili jednak nuli.' })
      return
    }
    const packaging: Packaging = {
      id: editingId ?? 0,
      name,
      weight,
      frozenGoods: draft.frozenGoods,
      oldPackaging: draft.oldPackaging,
    }
    setBusy(true)
    try {
      const saved = editingId === null ? await createPackaging(packaging) : await updatePackaging(packaging)
      setItems((list) =>
        editingId === null ? [...list, saved] : list.map((p) => (p.id === saved.id ? saved : p)),
      )
      setEditingId(saved.id)
      setDraft(draftFrom(saved))
      setStatus({ kind: 'info', text: 'Ambalaža je sačuvana.' })
    } catch (err) {
      setStatus({ kind: 'error', text: err instanceof Error && err.message ? err.message : 'Čuvanje nije uspelo.' })
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    if (busy) return
    // Like Dobavljači: Briši deletes the packaging loaded into the form.
    const target = items.find((p) => p.id === editingId)
    if (!target) {
      setStatus({ kind: 'error', text: 'Izaberite ambalažu u tabeli.' })
      return
    }
    if (!window.confirm(`Obrisati ambalažu ${target.id} ${target.name}?`)) return
    setBusy(true)
    try {
      await deletePackaging(target.id)
      setItems((list) => list.filter((p) => p.id !== target.id))
      setEditingId(null)
      setDraft(EMPTY_DRAFT)
      setStatus({ kind: 'info', text: 'Ambalaža je obrisana.' })
    } catch (err) {
      setStatus({ kind: 'error', text: err instanceof Error && err.message ? err.message : 'Brisanje nije uspelo.' })
    } finally {
      setBusy(false)
    }
  }

  // A grid checkbox saves right away, so many rows can be marked (e.g. as old
  // packaging) without loading each one into the form.
  const toggleFlag: ToggleFlag = async (p, flag, value) => {
    if (busy) return
    setBusy(true)
    try {
      const saved = await updatePackaging({ ...p, [flag]: value })
      setItems((list) => list.map((x) => (x.id === saved.id ? saved : x)))
      // Keep the form in step, without touching other unsaved edits there.
      if (editingId === saved.id) setDraft((d) => ({ ...d, [flag]: saved[flag] }))
      setStatus({ kind: 'info', text: 'Ambalaža je sačuvana.' })
    } catch (err) {
      setStatus({ kind: 'error', text: err instanceof Error && err.message ? err.message : 'Čuvanje nije uspelo.' })
    } finally {
      setBusy(false)
    }
  }

  const columns = buildColumns(toggleFlag, busy)

  const print = (rows: Packaging[]) => {
    flushSync(() => setPrintRows(rows))
    window.print()
  }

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
        <form className="packaging__form" aria-label="Ambalaža" onSubmit={handleSave}>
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
            <ActionButton icon="✖" label="Briši" onClick={handleDelete} danger disabled={busy || !ready} />
            <StatusLine status={status} />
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

        <div className="screen__grid">
          {loadState === 'loading' && <p className="screen__grid-state">Učitavanje…</p>}
          {loadState === 'error' && (
            <div className="screen__grid-state" role="alert">
              <p>Ambalaža nije učitana.</p>
              <button type="button" onClick={retryLoad}>
                Pokušaj ponovo
              </button>
            </div>
          )}
          {ready && (
            <DataGrid
              label="Ambalaža"
              columns={columns}
              rows={filtered}
              getRowKey={rowKey}
              selectedKey={editingId === null ? null : String(editingId)}
              onSelect={selectRow}
              exportName="ambalaza"
              xmlNames={{ root: 'packaging', row: 'item' }}
              onPrint={print}
              onMessage={(kind, text) => setStatus({ kind, text })}
            />
          )}
        </div>
      </main>

      <ScreenFooter />

      {/* Printed instead of the screen (see @media print in ScreenChrome.css). */}
      <section className="screen__print">{printRows && <PackagingPrintout rows={printRows} />}</section>
    </div>
  )
}

/** The "Ambalaža" report: ID, Naziv, Tezina, then "*** Kraj izveštaja ***". */
function PackagingPrintout({ rows }: { rows: Packaging[] }) {
  return (
    <div className="packaging__print">
      <h2 className="screen__print-title">Ambalaža</h2>
      <table className="screen__print-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Naziv</th>
            <th>Tezina</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id}>
              <td>{p.id}</td>
              <td>{p.name}</td>
              <td className="screen__num">{formatDecimal(p.weight)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="screen__print-end">
            <td colSpan={3}>*** Kraj izveštaja ***</td>
          </tr>
        </tfoot>
      </table>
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
