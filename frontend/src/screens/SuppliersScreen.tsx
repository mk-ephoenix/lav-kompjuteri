import { useCallback, useId, useMemo, useRef, useState, type MouseEvent, type ReactNode, type Ref } from 'react'
import { listPurchasePoints } from '../api/purchasePoints'
import { createSupplier, deleteSupplier, importSuppliers, listSuppliers, updateSupplier } from '../api/suppliers'
import { ContextMenu, type ContextMenuItem } from '../components/ContextMenu'
import { DataGrid, type GridColumn } from '../components/DataGrid'
import { ImportDialog } from '../components/ImportDialog'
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
import { PurchaseContract } from '../components/PurchaseContract'
import { SupplierCard } from '../components/SupplierCard'
import { BackArrowIcon } from '../components/TileIcons'
import { useCompany } from '../hooks/useCompany'
import { useLoadedList } from '../hooks/useLoadedList'
import { usePrintJob } from '../hooks/usePrintJob'
import { useRecordList } from '../hooks/useRecordList'
import type { PurchaseContractData, SupplierCardData } from '../types/printouts'
import type { PurchasePoint } from '../types/purchasePoint'
import type { Supplier } from '../types/supplier'
import {
  CARDS_PER_PAGE,
  EMPTY_CARD,
  EMPTY_CONTRACT,
  cardFromSupplier,
  contractFromSupplier,
} from '../utils/supplierPrintouts'
import { collectionPointName, supplierProblem, trimSupplier } from '../utils/supplierChecks'
import { plural } from '../utils/text'
import { duplicateKey, SUPPLIER_IMPORT_FIELDS, supplierFromCells } from './suppliers/importFields'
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

function columns(points: readonly PurchasePoint[]): GridColumn<Supplier>[] {
  return [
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
  { id: 'collectionPoint', label: 'Sabirno mesto', width: 140, value: (s) => collectionPointName(s.collectionPoint, points) },
  ]
}

// Columns of the "Dobavljači" printout (Štampaj), as in the spec.
function printColumns(points: readonly PurchasePoint[]): PrintColumn<Supplier>[] {
  return [
  { label: 'Šifra', value: (s) => s.code },
  { label: 'Ime i prezime', value: (s) => s.name },
  { label: 'Adresa', value: (s) => s.address },
  { label: 'Mesto', value: (s) => s.city },
  { label: 'Telefon', value: (s) => s.phone },
  { label: 'Broj rešenja', value: (s) => s.decisionNumber },
  { label: 'Tekući račun', value: (s) => s.bankAccount },
  { label: 'Matični broj', value: (s) => s.registrationNumber },
  { label: 'Sabirno mesto', value: (s) => collectionPointName(s.collectionPoint, points) },
  ]
}

/** What the next window.print() prints instead of the screen. */
type PrintJob =
  | { kind: 'list'; rows: Supplier[] }
  | { kind: 'import'; content: ReactNode }
  | { kind: 'cards'; cards: SupplierCardData[] }
  | { kind: 'contract'; contract: PurchaseContractData }

/** The open Kartica/Ugovor choice menu and where it was opened. */
type ToolMenu = { id: 'cards' | 'contract'; x: number; y: number }

/** Highest numeric code + 1, the code proposed for a new supplier. */
function nextSupplierCode(suppliers: Supplier[]): string {
  const max = suppliers.reduce((m, s) => (/^\d+$/.test(s.code) ? Math.max(m, Number(s.code)) : m), 0)
  return String(max + 1)
}

/** "Uvezeno 5 dobavljača, 2 reda preskočena." */
const importedMessage = (count: number, skipped: number) =>
  `${plural(count, 'Uvezen', 'Uvezena', 'Uvezeno')} ${count} ${plural(count, 'dobavljač', 'dobavljača', 'dobavljača')}` +
  (skipped > 0 ? `, ${skipped} ${plural(skipped, 'red preskočen', 'reda preskočena', 'redova preskočeno')}` : '') +
  '.'

const POINTS_FAILED = 'Otkupna mesta nisu učitana.'

const supplierKey = (s: Supplier) => s.code

interface SuppliersScreenProps {
  onBack: () => void
}

export function SuppliersScreen({ onBack }: SuppliersScreenProps) {
  // Codes ticked in the grid's checkbox column: whose cards "Označeni" prints.
  const [checkedCodes, setCheckedCodes] = useState<ReadonlySet<string>>(new Set())
  // "Sabirno mesto" is picked from the purchase points (Otkupno mesto).
  const points = useLoadedList(listPurchasePoints, 0, POINTS_FAILED)
  const pointItems = points.items
  const list = useRecordList<Supplier, Supplier>({
    load: listSuppliers,
    getKey: supplierKey,
    emptyDraft: EMPTY_SUPPLIER,
    toDraft: (s) => s,
    fromDraft: (draft) => {
      const supplier = trimSupplier(draft)
      return supplierProblem(supplier, points.loadState === 'ready' ? pointItems : null) ?? supplier
    },
    create: createSupplier,
    // The code can change, so the stored one says which supplier to replace.
    update: (s, editing) => updateSupplier(editing.code, s),
    remove: (s) => deleteSupplier(s.code),
    // The list is newest first.
    insertNew: 'first',
    messages: {
      saved: 'Dobavljač je sačuvan.',
      deleted: 'Dobavljač je obrisan.',
      selectFirst: 'Izaberite dobavljača u tabeli.',
      confirmDelete: (s) => `Obrisati dobavljača ${s.code} ${s.name}?`,
    },
    // A ticked supplier whose code changed stays ticked under the new code.
    onSaved: (saved, previous) => {
      if (!previous || saved.code === previous.code) return
      // Checked against the ticks as they are now, not when Snimi was pressed.
      setCheckedCodes((codes) =>
        codes.has(previous.code) ? new Set([...codes].map((c) => (c === previous.code ? saved.code : c))) : codes,
      )
    },
    onDeleted: (deleted) => setCheckedCodes((codes) => new Set([...codes].filter((c) => c !== deleted.code))),
  })
  const [printJob, print] = usePrintJob<PrintJob>()
  const company = useCompany()
  const [toolMenu, setToolMenu] = useState<ToolMenu | null>(null)
  // Rows the grid shows after its column searches; "Svi u tabeli" prints cards for these.
  const [shownRows, setShownRows] = useState<Supplier[]>([])
  const codeInputRef = useRef<HTMLInputElement>(null)
  const [importOpen, setImportOpen] = useState(false)
  const { items: suppliers, ready, busy, draft, setDraft, current } = list
  const gridColumns = useMemo(() => columns(pointItems), [pointItems])

  const field = (key: TextField) => ({
    value: draft[key],
    onChange: (value: string) => setDraft((d) => ({ ...d, [key]: value })),
  })

  const handleNew = () => {
    list.startNew({ ...EMPTY_SUPPLIER, code: nextSupplierCode(suppliers) })
    codeInputRef.current?.select()
  }

  const printList = (rows: Supplier[]) => print({ kind: 'list', rows })

  // ---- Uvoz dobavljača ----
  const runImport = async (records: Supplier[], skipped: number) => {
    const count = await importSuppliers(records)
    setImportOpen(false)
    list.retryLoad()
    list.setStatus({ kind: 'info', text: importedMessage(count, skipped) })
  }
  const closeImport = useCallback(() => setImportOpen(false), [])
  const printImport = useCallback((content: ReactNode) => print({ kind: 'import', content }), [print])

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
            disabled: !current,
            onSelect: () => current && print({ kind: 'cards', cards: [cardFromSupplier(current)] }),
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
            disabled: !current,
            onSelect: () => current && print({ kind: 'contract', contract: contractFromSupplier(current, company) }),
          },
          {
            id: 'blank',
            label: 'Prazan ugovor',
            separatorBefore: true,
            onSelect: () => print({ kind: 'contract', contract: EMPTY_CONTRACT }),
          },
        ]

  return (
    <div className="screen suppliers">
      <ScreenHeader icon="🧑‍💼" title="Dobavljači">
        <nav className="screen__toolbar" aria-label="Akcije">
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
      </ScreenHeader>

      <main className="screen__main">
        <form className="suppliers__form" aria-label="Dobavljač" onSubmit={list.save}>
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
              <CollectionPointField
                value={draft.collectionPoint}
                onChange={(collectionPoint) => setDraft((d) => ({ ...d, collectionPoint }))}
                points={pointItems}
                loadState={points.loadState}
                onRetry={points.retry}
              />
            </div>
          </div>

          <div className="screen__actions">
            <ActionButton icon="📄" label="Novi" onClick={handleNew} disabled={busy || !ready} />
            <ActionButton icon="✔" label="Snimi" type="submit" primary disabled={busy || !ready} />
            <ActionButton icon="✖" label="Briši" onClick={list.remove} danger disabled={busy || !ready} />
            <ActionButton
              icon="📥"
              label="Uvoz dobavljača"
              onClick={() => setImportOpen(true)}
              disabled={busy || !ready || points.loadState !== 'ready'}
            />
            <StatusLine status={list.status} />
          </div>
        </form>

        <ScreenGrid loadState={list.loadState} errorText="Dobavljači nisu učitani." onRetry={list.retryLoad}>
          <DataGrid
            label="Dobavljači"
            columns={gridColumns}
            rows={suppliers}
            getRowKey={supplierKey}
            selectedKey={list.editingKey}
            onSelect={list.selectRecord}
            exportName="dobavljaci"
            xmlNames={{ root: 'suppliers', row: 'supplier' }}
            onPrint={printList}
            onShownRowsChange={setShownRows}
            checkedKeys={checkedCodes}
            onCheckedChange={setCheckedCodes}
            onMessage={(kind, text) => list.setStatus({ kind, text })}
          />
        </ScreenGrid>
      </main>

      <ScreenFooter />

      {importOpen && (
        <ImportDialog
          title="Uvoz dobavljača"
          icon="📥"
          fields={SUPPLIER_IMPORT_FIELDS}
          convert={supplierFromCells(suppliers, pointItems)}
          duplicateKey={duplicateKey}
          onImport={runImport}
          onClose={closeImport}
          onPrint={printImport}
        />
      )}

      {/* Printed instead of the screen (see @media print). */}
      <section className="screen__print">{printJob && <Printout job={printJob} points={pointItems} />}</section>
    </div>
  )
}

function Printout({ job, points }: { job: PrintJob; points: readonly PurchasePoint[] }) {
  if (job.kind === 'import') return job.content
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
    <PrintedList
      title="Dobavljači"
      columns={printColumns(points)}
      rows={job.rows}
      getKey={supplierKey}
      className="suppliers__print-list"
    />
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

interface CollectionPointFieldProps {
  value: number
  onChange: (value: number) => void
  points: readonly PurchasePoint[]
  loadState: 'loading' | 'ready' | 'error'
  onRetry: () => void
}

/** "Sabirno mesto": one of the purchase points, or none (0). */
function CollectionPointField({ value, onChange, points, loadState, onRetry }: CollectionPointFieldProps) {
  const id = useId()
  // A stored number the list doesn't have (yet) stays selectable, so saving keeps it.
  const unknown = value !== 0 && !points.some((p) => p.id === value)
  return (
    <div className="supplier-field supplier-field--collection-point">
      <label htmlFor={id}>Sabirno mesto</label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-describedby={loadState === 'error' ? `${id}-error` : undefined}
      >
        <option value={0}>{loadState === 'loading' ? 'Učitavanje…' : ''}</option>
        {unknown && <option value={value}>{value}</option>}
        {points.map((p) => (
          <option key={p.id} value={p.id}>
            {p.id} – {p.name}
          </option>
        ))}
      </select>
      {loadState === 'error' && (
        <p className="supplier-field__error" id={`${id}-error`} role="alert">
          {POINTS_FAILED}{' '}
          <button type="button" onClick={onRetry}>
            Pokušaj ponovo
          </button>
        </p>
      )}
    </div>
  )
}
