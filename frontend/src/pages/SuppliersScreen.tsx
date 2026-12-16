import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react'
import { flushSync } from 'react-dom'
import { createSupplier, deleteSupplier, listSuppliers, updateSupplier } from '../api/suppliers'
import { ContextMenu, type ContextMenuItem } from '../components/ContextMenu'
import { DataGrid, type GridColumn } from '../components/DataGrid'
import { PurchaseContract } from '../components/PurchaseContract'
import { SupplierCard } from '../components/SupplierCard'
import { BackArrowIcon } from '../components/TileIcons'
import type { PurchaseContractData, SupplierCardData } from '../types/printouts'
import type { Supplier } from '../types/supplier'
import { APP_VERSION, COMPANY } from '../utils/appInfo'
import {
  CARDS_PER_PAGE,
  EMPTY_CARD,
  EMPTY_CONTRACT,
  cardFromSupplier,
  contractFromSupplier,
} from '../utils/supplierPrintouts'
import './SuppliersScreen.css'

// Spec: docs/screens/suppliers/DESCRIPTION.md and the screenshots next to it.
// Form labels are spelled as in the spec (no diacritics, like the original app);
// the grid's context-menu labels are in English there too.

type TextField = Exclude<keyof Supplier, 'collectionPoint'>

const EMPTY_SUPPLIER: Supplier = {
  code: '',
  name: '',
  address: '',
  city: '',
  phone: '',
  registrationNumber: '',
  decisionNumber: '',
  bankAccount: '',
  taxId: '',
  farmId: '',
  collectionPoint: 0,
}

const COLUMNS: GridColumn<Supplier>[] = [
  { id: 'code', label: 'Šifra', width: 70, value: (s) => s.code },
  { id: 'name', label: 'IME', width: 250, value: (s) => s.name },
  { id: 'address', label: 'Adresa', width: 200, value: (s) => s.address },
  { id: 'city', label: 'Mesto', width: 120, value: (s) => s.city },
  { id: 'phone', label: 'Telefon', width: 110, value: (s) => s.phone },
  { id: 'bankAccount', label: 'Tekući račun', width: 150, value: (s) => s.bankAccount },
  { id: 'farmId', label: 'BPG', width: 125, value: (s) => s.farmId },
  { id: 'taxId', label: 'PIB', width: 110, value: (s) => s.taxId },
  { id: 'decisionNumber', label: 'Broj rešenja', width: 130, value: (s) => s.decisionNumber },
  { id: 'registrationNumber', label: 'Matični broj', width: 125, value: (s) => s.registrationNumber },
  { id: 'collectionPoint', label: 'Sabirno mesto', width: 140, value: (s) => String(s.collectionPoint) },
]

// Columns of the "Dobavljači" printout (Štampaj), as in the spec.
const PRINT_COLUMNS: { label: string; value: (s: Supplier) => string }[] = [
  { label: 'Šifra', value: (s) => s.code },
  { label: 'Ime i prezime', value: (s) => s.name },
  { label: 'Adresa', value: (s) => s.address },
  { label: 'Mesto', value: (s) => s.city },
  { label: 'Telefon', value: (s) => s.phone },
  { label: 'Broj rešenja', value: (s) => s.decisionNumber },
  { label: 'Tekući račun', value: (s) => s.bankAccount },
  { label: 'Matični broj', value: (s) => s.registrationNumber },
  { label: 'Sabirno mesto', value: (s) => String(s.collectionPoint) },
]

type Status = { kind: 'info' | 'error'; text: string }

/** What the next window.print() prints instead of the screen. */
type PrintJob =
  | { kind: 'list'; rows: Supplier[] }
  | { kind: 'cards'; cards: SupplierCardData[] }
  | { kind: 'contract'; contract: PurchaseContractData }

/** The open Kartica/Ugovor choice menu and where it was opened. */
type ToolMenu = { id: 'cards' | 'contract'; x: number; y: number }

/** Highest numeric code + 1, the code proposed for a new supplier. */
function nextSupplierCode(suppliers: Supplier[]): string {
  const max = suppliers.reduce((m, s) => (/^\d+$/.test(s.code) ? Math.max(m, Number(s.code)) : m), 0)
  return String(max + 1)
}

function trimFields(s: Supplier): Supplier {
  return {
    ...s,
    code: s.code.trim(),
    name: s.name.trim(),
    address: s.address.trim(),
    city: s.city.trim(),
    phone: s.phone.trim(),
    registrationNumber: s.registrationNumber.trim(),
    decisionNumber: s.decisionNumber.trim(),
    bankAccount: s.bankAccount.trim(),
    taxId: s.taxId.trim(),
    farmId: s.farmId.trim(),
  }
}

function validate(s: Supplier): string | null {
  if (s.code === '') return 'Unesite šifru dobavljača.'
  if (!/^\d+$/.test(s.code)) return 'Šifra sme da sadrži samo cifre.'
  if (s.name === '') return 'Unesite ime dobavljača.'
  return null
}

const errorText = (err: unknown, fallback: string) =>
  err instanceof Error && err.message ? err.message : fallback

interface SuppliersScreenProps {
  onBack: () => void
}

export function SuppliersScreen({ onBack }: SuppliersScreenProps) {
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [loadAttempt, setLoadAttempt] = useState(0)
  // Code of the supplier loaded into the form; null while entering a new one.
  const [selectedCode, setSelectedCode] = useState<string | null>(null)
  const [draft, setDraft] = useState<Supplier>(EMPTY_SUPPLIER)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<Status | null>(null)
  const [printJob, setPrintJob] = useState<PrintJob | null>(null)
  const [toolMenu, setToolMenu] = useState<ToolMenu | null>(null)
  // Rows the grid shows after its column searches; "Svi u tabeli" prints cards for these.
  const [shownRows, setShownRows] = useState<Supplier[]>([])
  // Codes ticked in the grid's checkbox column: whose cards "Označeni" prints.
  const [checkedCodes, setCheckedCodes] = useState<ReadonlySet<string>>(new Set())
  const codeInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    listSuppliers().then(
      (list) => {
        if (cancelled) return
        setSuppliers(list)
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

  const ready = loadState === 'ready'

  // After printing, forget the job so Ctrl+P prints the screen's list again.
  useEffect(() => {
    const clear = () => setPrintJob(null)
    window.addEventListener('afterprint', clear)
    return () => window.removeEventListener('afterprint', clear)
  }, [])

  const retryLoad = () => {
    setLoadState('loading')
    setLoadAttempt((n) => n + 1)
  }

  const field = (key: TextField) => ({
    value: draft[key],
    onChange: (value: string) => setDraft((d) => ({ ...d, [key]: value })),
  })

  const selectRow = (supplier: Supplier) => {
    // A save/delete in flight will set the selection itself when it finishes.
    if (busy) return
    setSelectedCode(supplier.code)
    setDraft(supplier)
    setStatus(null)
  }

  const handleNew = () => {
    flushSync(() => {
      setSelectedCode(null)
      setDraft({ ...EMPTY_SUPPLIER, code: nextSupplierCode(suppliers) })
      setStatus(null)
    })
    codeInputRef.current?.select()
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (busy || !ready) return
    const supplier = trimFields(draft)
    const invalid = validate(supplier)
    if (invalid) {
      setStatus({ kind: 'error', text: invalid })
      return
    }
    setBusy(true)
    try {
      const saved =
        selectedCode === null
          ? await createSupplier(supplier)
          : await updateSupplier(selectedCode, supplier)
      setSuppliers((list) =>
        selectedCode === null ? [saved, ...list] : list.map((s) => (s.code === selectedCode ? saved : s)),
      )
      // A ticked supplier whose code changed stays ticked under the new code.
      if (selectedCode !== null && saved.code !== selectedCode && checkedCodes.has(selectedCode)) {
        setCheckedCodes((codes) => new Set([...codes].map((c) => (c === selectedCode ? saved.code : c))))
      }
      setSelectedCode(saved.code)
      setDraft(saved)
      setStatus({ kind: 'info', text: 'Dobavljač je sačuvan.' })
    } catch (err) {
      setStatus({ kind: 'error', text: errorText(err, 'Čuvanje nije uspelo.') })
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    if (busy) return
    const current = suppliers.find((s) => s.code === selectedCode)
    if (!current) {
      setStatus({ kind: 'error', text: 'Izaberite dobavljača u tabeli.' })
      return
    }
    if (!window.confirm(`Obrisati dobavljača ${current.code} ${current.name}?`)) return
    setBusy(true)
    try {
      await deleteSupplier(current.code)
      setSuppliers((list) => list.filter((s) => s.code !== current.code))
      setCheckedCodes((codes) => new Set([...codes].filter((c) => c !== current.code)))
      setSelectedCode(null)
      setDraft(EMPTY_SUPPLIER)
      setStatus({ kind: 'info', text: 'Dobavljač je obrisan.' })
    } catch (err) {
      setStatus({ kind: 'error', text: errorText(err, 'Brisanje nije uspelo.') })
    } finally {
      setBusy(false)
    }
  }

  const print = (job: PrintJob) => {
    flushSync(() => setPrintJob(job))
    window.print()
  }

  const printList = (rows: Supplier[]) => print({ kind: 'list', rows })

  const selected = suppliers.find((s) => s.code === selectedCode) ?? null

  // Ticked suppliers in the grid's current order; ticked rows hidden by a search come last.
  const checkedSuppliers = [
    ...shownRows,
    ...suppliers.filter((s) => !shownRows.includes(s)),
  ].filter((s) => checkedCodes.has(s.code))

  const openToolMenu = (id: ToolMenu['id']) => (e: MouseEvent<HTMLButtonElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    setToolMenu((open) => (open?.id === id ? null : { id, x: box.left, y: box.bottom }))
  }
  const closeToolMenu = useCallback(() => setToolMenu(null), [])

  const toolMenuItems: ContextMenuItem[] =
    toolMenu?.id === 'cards'
      ? [
          {
            id: 'selected',
            label: 'Izabrani dobavljač',
            disabled: !selected,
            onSelect: () => selected && print({ kind: 'cards', cards: [cardFromSupplier(selected)] }),
          },
          {
            id: 'checked',
            label: `Označeni (${checkedSuppliers.length})`,
            disabled: checkedSuppliers.length === 0,
            onSelect: () => print({ kind: 'cards', cards: checkedSuppliers.map((s) => cardFromSupplier(s)) }),
          },
          {
            id: 'shown',
            label: `Svi u tabeli (${shownRows.length})`,
            disabled: shownRows.length === 0,
            onSelect: () => print({ kind: 'cards', cards: shownRows.map((s) => cardFromSupplier(s)) }),
          },
          {
            id: 'blank',
            label: 'Prazne kartice',
            separatorBefore: true,
            onSelect: () => print({ kind: 'cards', cards: Array<SupplierCardData>(CARDS_PER_PAGE).fill(EMPTY_CARD) }),
          },
        ]
      : [
          {
            id: 'selected',
            label: 'Izabrani dobavljač',
            disabled: !selected,
            onSelect: () => selected && print({ kind: 'contract', contract: contractFromSupplier(selected) }),
          },
          {
            id: 'blank',
            label: 'Prazan ugovor',
            separatorBefore: true,
            onSelect: () => print({ kind: 'contract', contract: EMPTY_CONTRACT }),
          },
        ]

  return (
    <div className="suppliers">
      <header className="suppliers__header">
        <div className="suppliers__brand">
          <span className="suppliers__avatar" aria-hidden="true">
            🧑‍💼
          </span>
          <div>
            <p className="suppliers__company">{COMPANY.shortName}</p>
            <p className="suppliers__site">{COMPANY.site}</p>
          </div>
        </div>
        <h1 className="suppliers__title">Dobavljači</h1>
        <nav className="suppliers__toolbar" aria-label="Akcije">
          <ToolbarButton icon="💳" label="Kartica" expanded={toolMenu?.id === 'cards'} onClick={openToolMenu('cards')} />
          <ToolbarButton
            icon="📜"
            label="Ugovor"
            expanded={toolMenu?.id === 'contract'}
            onClick={openToolMenu('contract')}
          />
          {/* Štampaj prints all suppliers; the grid's "Print..." prints the filtered rows. */}
          <ToolbarButton icon="🖨️" label="Štampaj" disabled={!ready} onClick={() => printList(suppliers)} />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
        {toolMenu && (
          <ContextMenu
            key={toolMenu.id}
            x={toolMenu.x}
            y={toolMenu.y}
            label={toolMenu.id === 'cards' ? 'Kartica' : 'Ugovor'}
            items={toolMenuItems}
            onClose={closeToolMenu}
          />
        )}
      </header>

      <main className="suppliers__main">
        <form className="suppliers__form" aria-label="Dobavljač" onSubmit={handleSave}>
          <div className="suppliers__panel">
            <div className="suppliers__fields suppliers__fields--top">
              <Field
                label="Sifra dob"
                {...field('code')}
                inputRef={codeInputRef}
                className="supplier-field--code"
                inputMode="numeric"
                maxLength={10}
              />
              <Field label="Ime" {...field('name')} className="supplier-field--name" maxLength={60} />
            </div>
            <div className="suppliers__fields suppliers__fields--left">
              <Field label="Adresa" {...field('address')} maxLength={60} />
              <Field label="Mesto" {...field('city')} maxLength={40} />
              <Field label="Telefon" {...field('phone')} className="supplier-field--phone" maxLength={30} />
            </div>
            <div className="suppliers__fields suppliers__fields--right">
              <Field label="Maticni broj" {...field('registrationNumber')} inputMode="numeric" maxLength={13} />
              <Field label="PIB" {...field('taxId')} inputMode="numeric" maxLength={9} />
              <Field label="Resenje" {...field('decisionNumber')} maxLength={20} />
              <Field label="BPG" {...field('farmId')} inputMode="numeric" maxLength={12} />
              <Field
                label="Tekuci racun"
                {...field('bankAccount')}
                className="supplier-field--account"
                maxLength={25}
              />
            </div>
          </div>

          <div className="suppliers__actions">
            <ActionButton icon="📄" label="Novi" onClick={handleNew} disabled={busy || !ready} />
            <ActionButton icon="✔" label="Snimi" type="submit" primary disabled={busy || !ready} />
            <ActionButton icon="✖" label="Briši" onClick={handleDelete} danger disabled={busy || !ready} />
            <p
              className={`suppliers__status${status?.kind === 'error' ? ' suppliers__status--error' : ''}`}
              aria-live={status?.kind === 'error' ? 'assertive' : 'polite'}
            >
              {status?.text}
            </p>
          </div>
        </form>

        <div className="suppliers__grid">
          {loadState === 'loading' && <p className="suppliers__grid-state">Učitavanje…</p>}
          {loadState === 'error' && (
            <div className="suppliers__grid-state" role="alert">
              <p>Dobavljači nisu učitani.</p>
              <button type="button" onClick={retryLoad}>
                Pokušaj ponovo
              </button>
            </div>
          )}
          {ready && (
            <DataGrid
              label="Dobavljači"
              columns={COLUMNS}
              rows={suppliers}
              getRowKey={(s) => s.code}
              selectedKey={selectedCode}
              onSelect={selectRow}
              exportName="dobavljaci"
              xmlNames={{ root: 'suppliers', row: 'supplier' }}
              onPrint={printList}
              onShownRowsChange={setShownRows}
              checkedKeys={checkedCodes}
              onCheckedChange={setCheckedCodes}
              onMessage={(kind, text) => setStatus({ kind, text })}
            />
          )}
        </div>
      </main>

      <footer className="suppliers__footer">
        <span>Copyright R-Soft</span>
        <span>Version {APP_VERSION}</span>
      </footer>

      {/* Printed instead of the screen (see @media print). */}
      <section className="suppliers__print">{printJob && <Printout job={printJob} />}</section>
    </div>
  )
}

function Printout({ job }: { job: PrintJob }) {
  if (job.kind === 'cards') {
    return (
      <div className="supplier-cards">
        {job.cards.map((card, i) => (
          // Blank cards are identical, so position is the only key.
          // oxlint-disable-next-line react/no-array-index-key
          <SupplierCard key={i} data={card} />
        ))}
      </div>
    )
  }
  if (job.kind === 'contract') return <PurchaseContract data={job.contract} />
  return (
    <div className="suppliers__print-list">
      <h2 className="suppliers__print-title">Dobavljači</h2>
      <table className="suppliers__print-table">
        <thead>
          <tr>
            {PRINT_COLUMNS.map((c) => (
              <th key={c.label}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {job.rows.map((s) => (
            <tr key={s.code}>
              {PRINT_COLUMNS.map((c) => (
                <td key={c.label}>{c.value(s)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

interface FieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  className?: string
  inputRef?: Ref<HTMLInputElement>
  inputMode?: 'numeric'
  maxLength?: number
}

function Field({ label, value, onChange, className, inputRef, inputMode, maxLength }: FieldProps) {
  const id = useId()
  return (
    <div className={`supplier-field${className ? ` ${className}` : ''}`}>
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

interface ToolbarButtonProps {
  icon: ReactNode
  label: string
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void
  disabled?: boolean
  /** Set when the button opens a menu: whether it is open. */
  expanded?: boolean
}

function ToolbarButton({ icon, label, onClick, disabled, expanded }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      className="suppliers__tool"
      onClick={onClick}
      disabled={disabled}
      aria-expanded={expanded}
      aria-haspopup={expanded === undefined ? undefined : 'true'}
      // While its menu is open, keep the menu's outside-click handler from
      // closing it first, so this click closes it instead of reopening it.
      onPointerDown={expanded ? (e) => e.stopPropagation() : undefined}
    >
      <span className="suppliers__tool-icon" aria-hidden="true">
        {icon}
      </span>
      {label}
    </button>
  )
}

interface ActionButtonProps {
  icon: string
  label: string
  onClick?: () => void
  type?: 'button' | 'submit'
  primary?: boolean
  danger?: boolean
  disabled?: boolean
}

function ActionButton({ icon, label, onClick, type = 'button', primary, danger, disabled }: ActionButtonProps) {
  const variant = primary ? ' suppliers__action--primary' : danger ? ' suppliers__action--danger' : ''
  return (
    <button type={type} className={`suppliers__action${variant}`} onClick={onClick} disabled={disabled}>
      <span className="suppliers__action-icon" aria-hidden="true">
        {icon}
      </span>
      {label}
    </button>
  )
}
