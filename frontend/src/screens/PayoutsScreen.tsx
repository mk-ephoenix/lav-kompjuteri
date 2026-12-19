import { useCallback, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { deletePayment, importPayments, listPaymentsByDate, listPaymentsBySupplier } from '../api/payments'
import { DataGrid } from '../components/DataGrid'
import { DateField } from '../components/DateField'
import { FilterBar, type FilterOption } from '../components/FilterBar'
import { LookupButton } from '../components/FormFields'
import { ImportDialog } from '../components/ImportDialog'
import { LookupDialog } from '../components/LookupDialog'
import {
  ActionButton,
  ScreenFooter,
  ScreenGrid,
  ScreenHeader,
  StatusLine,
  ToolbarButton,
  type Status,
} from '../components/ScreenChrome'
import { ScreenTabs, type ScreenTab } from '../components/ScreenTabs'
import { BackArrowIcon } from '../components/TileIcons'
import { useLoadedList } from '../hooks/useLoadedList'
import { usePrintJob } from '../hooks/usePrintJob'
import { DELETE_FAILED, errorMessage } from '../hooks/useRecordList'
import type { Payment } from '../types/payment'
import type { Supplier } from '../types/supplier'
import { parseIsoDate, toIsoDate } from '../utils/formatDate'
import { plural } from '../utils/text'
import {
  ALL_COLUMNS,
  AMOUNT_TOTALS,
  DAILY_COLUMNS,
  paymentKey,
  SUPPLIER_COLUMNS,
  SUPPLIER_LOOKUP_COLUMNS,
  supplierKey,
} from './payouts/columns'
import { EntryTab } from './payouts/EntryTab'
import { duplicateKey, PAYMENT_IMPORT_FIELDS, paymentFromCells } from './payouts/importFields'
import { DailyPayoutsReport, SupplierList, SupplierPayoutsReport, YearPayoutsReport } from './payouts/reports'
import { usePayoutForm } from './payouts/usePayoutForm'
import { useSuppliers } from './payouts/useSuppliers'
import './PayoutsScreen.css'

// Spec: docs/screens/payouts/DESCRIPTION.md and the screenshots next to it.
// Four tabs: "Unos" (form + the supplier's payouts), "Spisak svih isplata",
// "Spisak dnevnih isplata" and "Isplate dobavljaču". Štampaj prints the
// company report of the active tab.

type Tab = 'entry' | 'all' | 'daily' | 'supplier'
type ListTab = Exclude<Tab, 'entry'>

const TABS: readonly ScreenTab<Tab>[] = [
  { id: 'entry', label: 'Unos' },
  { id: 'all', label: 'Spisak svih isplata' },
  { id: 'daily', label: 'Spisak dnevnih isplata' },
  { id: 'supplier', label: 'Isplate dobavljaču' },
]

const LOAD_FAILED = 'Isplate nisu učitane.'

type AllFilter = 'all' | 'year'
const ALL_FILTERS: readonly FilterOption<AllFilter>[] = [
  { id: 'all', label: 'Sve isplate' },
  { id: 'year', label: 'Isplate u godini:' },
]
const NOTHING_TO_PRINT = 'Nema podataka.'

/** "Uvezeno 5 isplata, 2 reda preskočena." */
const importedMessage = (count: number, skipped: number) =>
  `${plural(count, 'Uvezena', 'Uvezene', 'Uvezeno')} ${count} ${plural(count, 'isplata', 'isplate', 'isplata')}` +
  (skipped > 0 ? `, ${skipped} ${plural(skipped, 'red preskočen', 'reda preskočena', 'redova preskočeno')}` : '') +
  '.'

interface PayoutsScreenProps {
  onBack: () => void
}

export function PayoutsScreen({ onBack }: PayoutsScreenProps) {
  const [tab, setTab] = useState<Tab>('entry')
  // Bumped after every save, delete or import, so the lists opened in other tabs reload.
  const [changes, setChanges] = useState(0)
  const changed = useCallback(() => setChanges((n) => n + 1), [])
  const suppliers = useSuppliers()
  const form = usePayoutForm(suppliers, changed)
  const { list } = form
  const [printJob, print] = usePrintJob<ReactNode>()
  const [lookup, setLookup] = useState<'entry' | 'supplier' | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [statuses, setStatuses] = useState<Partial<Record<ListTab, Status | null>>>({})
  const codeRef = useRef<HTMLInputElement>(null)
  const ids = { daily: useId(), supplier: useId() }
  // The day the screen was opened: the default date for imported rows.
  const [today] = useState(() => toIsoDate(new Date()))

  const setTabStatus = (t: ListTab, status: Status | null) => setStatuses((s) => ({ ...s, [t]: status }))
  const showStatus = (status: Status) => (tab === 'entry' ? list.setStatus(status) : setTabStatus(tab, status))

  // ---- Unos ----
  const entryCode = list.draft.supplierCode.trim()
  const entryRows = entryCode === '' ? [] : form.items.filter((p) => p.supplierCode === entryCode)

  const startNew = () => {
    form.startNew()
    codeRef.current?.focus()
  }

  // ---- Spisak svih isplata: the same list as Unos ----
  const [allSelected, setAllSelected] = useState<string | null>(null)
  // "Sve isplate" or the payouts of one year (and what Štampaj prints).
  const [allFilter, setAllFilter] = useState<AllFilter>('all')
  const [year, setYear] = useState(() => Number(today.slice(0, 4)))
  const years = useMemo(() => {
    const found = new Set(form.items.map((p) => Number(p.date.slice(0, 4))))
    found.add(Number(today.slice(0, 4)))
    return [...found].sort((a, b) => b - a)
  }, [form.items, today])
  const allRows = useMemo(
    () => (allFilter === 'all' ? form.items : form.items.filter((p) => p.date.startsWith(`${year}-`))),
    [allFilter, year, form.items],
  )

  // ---- Spisak dnevnih isplata ----
  // The date in the bar: a typed date opens on Enter, a calendar pick at once.
  const [dailyDate, setDailyDate] = useState(today)
  // A new object on every load (date picked or Enter), so the same day can be loaded again.
  const [dailyQuery, setDailyQuery] = useState<{ date: string }>(() => ({ date: today }))
  const dailyLoad = useMemo(() => () => listPaymentsByDate(dailyQuery.date), [dailyQuery])
  const daily = useLoadedList(dailyLoad, changes, LOAD_FAILED)
  const [dailySelected, setDailySelected] = useState<string | null>(null)
  const [dailyBusy, setDailyBusy] = useState(false)

  const openDaily = (date: string) => {
    if (!parseIsoDate(date)) {
      setTabStatus('daily', { kind: 'error', text: 'Unesite ispravan datum.' })
      return
    }
    setTabStatus('daily', null)
    setDailySelected(null)
    setDailyQuery({ date })
  }

  const deleteDaily = async () => {
    if (dailyBusy) return
    const target = daily.items.find((p) => paymentKey(p) === dailySelected)
    if (!target) {
      setTabStatus('daily', { kind: 'error', text: 'Izaberite isplatu u tabeli.' })
      return
    }
    if (!window.confirm(`Obrisati isplatu ${target.id} ${target.supplierName}?`)) return
    setDailyBusy(true)
    try {
      await deletePayment(target.id)
      const key = paymentKey(target)
      list.removeItem(key)
      if (list.editingKey === key) form.startNew()
      setDailySelected(null)
      changed()
      setTabStatus('daily', { kind: 'info', text: 'Isplata je obrisana.' })
    } catch (err) {
      setTabStatus('daily', { kind: 'error', text: errorMessage(err, DELETE_FAILED) })
    } finally {
      setDailyBusy(false)
    }
  }

  // ---- Isplate dobavljaču ----
  const [supplierInput, setSupplierInput] = useState('')
  const [supplierQuery, setSupplierQuery] = useState<{ code: string } | null>(null)
  const supplierLoad = useMemo(
    () => (supplierQuery === null ? null : () => listPaymentsBySupplier(supplierQuery.code)),
    [supplierQuery],
  )
  const bySupplier = useLoadedList(supplierLoad, changes, LOAD_FAILED)
  const [supplierSelected, setSupplierSelected] = useState<string | null>(null)

  const openSupplier = (code: string) => {
    const c = code.trim()
    let error = ''
    if (c === '') error = 'Izaberite dobavljača.'
    else if (suppliers.suppliers.state === 'ready' && !suppliers.find(c)) error = `Dobavljač sa šifrom ${c} ne postoji.`
    if (error) {
      setTabStatus('supplier', { kind: 'error', text: error })
      return
    }
    setTabStatus('supplier', null)
    setSupplierSelected(null)
    setSupplierQuery({ code: c })
  }

  // ---- Printing: the report of the active tab ----
  const printSupplierReport = (supplier: Supplier | null, rows: Payment[]) => {
    // Without the supplier list there is no supplier box to print: say why.
    if (!supplier && suppliers.suppliers.state === 'error')
      showStatus({ kind: 'error', text: suppliers.suppliers.message })
    else if (!supplier && suppliers.suppliers.state === 'loading')
      showStatus({ kind: 'error', text: 'Dobavljači se još učitavaju.' })
    else if (!supplier) showStatus({ kind: 'error', text: 'Izaberite dobavljača.' })
    else if (rows.length === 0) showStatus({ kind: 'error', text: NOTHING_TO_PRINT })
    else print(<SupplierPayoutsReport supplier={supplier} rows={rows} />)
  }
  const printYear = (rows: Payment[]) => {
    if (rows.length === 0) showStatus({ kind: 'error', text: NOTHING_TO_PRINT })
    else print(<YearPayoutsReport rows={rows} year={allFilter === 'all' ? null : year} />)
  }
  const printDaily = (rows: Payment[]) => {
    if (rows.length === 0) showStatus({ kind: 'error', text: NOTHING_TO_PRINT })
    else print(<DailyPayoutsReport rows={rows} date={dailyQuery.date} />)
  }
  const queriedSupplier = supplierQuery ? suppliers.find(supplierQuery.code) : null

  const printActive = () => {
    if (tab === 'entry') printSupplierReport(suppliers.find(entryCode), entryRows)
    else if (tab === 'all') printYear(allRows)
    else if (tab === 'daily') printDaily(daily.items)
    else printSupplierReport(queriedSupplier, bySupplier.items)
  }
  const printReady =
    tab === 'entry' || tab === 'all'
      ? list.ready
      : (tab === 'daily' ? daily : bySupplier).loadState === 'ready'

  // ---- Uvoz isplata ----
  const importDefaults = {
    date: parseIsoDate(list.draft.date) ? list.draft.date : today,
    kind: list.draft.kind,
  }
  const runImport = async (records: Payment[], skipped: number) => {
    const count = await importPayments(records)
    setImportOpen(false)
    list.retryLoad()
    changed()
    list.setStatus({ kind: 'info', text: importedMessage(count, skipped) })
  }
  const closeImport = useCallback(() => setImportOpen(false), [])
  const closeLookup = useCallback(() => setLookup(null), [])

  const lookupKey = lookup === 'entry' ? entryCode : supplierInput.trim()

  return (
    <div className="screen payouts">
      <ScreenHeader icon="💰" title="Isplate">
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon="🖨️" label="Štampaj" disabled={!printReady} onClick={printActive} />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>

      <ScreenTabs label="Isplate" tabs={TABS} value={tab} onChange={setTab} />

      <main className="screen__main payouts__main" role="tabpanel" aria-label={TABS.find((t) => t.id === tab)?.label}>
        {tab === 'entry' && (
          <EntryTab
            form={form}
            suppliers={suppliers}
            rows={entryRows}
            codeRef={codeRef}
            onNew={startNew}
            onLookup={() => setLookup('entry')}
            onImport={() => setImportOpen(true)}
            onPrintRows={(rows) => printSupplierReport(suppliers.find(entryCode), rows)}
          />
        )}

        {tab === 'all' && (
          <>
            <FilterBar
              options={ALL_FILTERS}
              value={allFilter}
              onChange={(f) => {
                setAllFilter(f)
                setTabStatus('all', null)
              }}
            >
              <select
                aria-label="Godina"
                value={year}
                onChange={(e) => {
                  setYear(Number(e.target.value))
                  setAllFilter('year')
                  setTabStatus('all', null)
                }}
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </FilterBar>
            {statuses.all && (
              <div className="payouts__bar">
                <StatusLine status={statuses.all} />
              </div>
            )}
            <ScreenGrid loadState={list.loadState} errorText={LOAD_FAILED} onRetry={list.retryLoad}>
              <DataGrid
                label="Spisak svih isplata"
                detail
                columns={ALL_COLUMNS}
                rows={allRows}
                getRowKey={paymentKey}
                selectedKey={allSelected}
                onSelect={(p) => setAllSelected(paymentKey(p))}
                exportName="isplate"
                xmlNames={{ root: 'payouts', row: 'payout' }}
                onPrint={printYear}
                onMessage={(kind, text) => setTabStatus('all', { kind, text })}
                totals={AMOUNT_TOTALS}
              />
            </ScreenGrid>
          </>
        )}

        {tab === 'daily' && (
          <>
            <form
              className="payouts__bar"
              aria-label="Spisak isplata za dan"
              onSubmit={(e) => {
                e.preventDefault()
                openDaily(dailyDate)
              }}
            >
              <label htmlFor={ids.daily} className="payouts__bar-title">
                Spisak isplata za dan:
              </label>
              <DateField id={ids.daily} value={dailyDate} onChange={setDailyDate} onPick={openDaily} />
              <button type="submit" hidden />
              <span className="payouts__bar-end">
                <StatusLine status={statuses.daily ?? null} />
                <ActionButton
                  icon="✖"
                  label="Briši"
                  danger
                  onClick={deleteDaily}
                  disabled={dailyBusy || daily.loadState !== 'ready'}
                />
              </span>
            </form>
            <ScreenGrid loadState={daily.loadState} errorText={daily.errorText} onRetry={daily.retry}>
              <DataGrid
                label="Spisak dnevnih isplata"
                detail
                columns={DAILY_COLUMNS}
                rows={daily.items}
                getRowKey={paymentKey}
                selectedKey={dailySelected}
                onSelect={(p) => !dailyBusy && setDailySelected(paymentKey(p))}
                exportName="isplate"
                xmlNames={{ root: 'payouts', row: 'payout' }}
                onPrint={printDaily}
                onMessage={(kind, text) => setTabStatus('daily', { kind, text })}
                totals={AMOUNT_TOTALS}
              />
            </ScreenGrid>
          </>
        )}

        {tab === 'supplier' && (
          <>
            <form
              className="payouts__bar"
              aria-label="Isplate dobavljaču"
              onSubmit={(e) => {
                e.preventDefault()
                openSupplier(supplierInput)
              }}
            >
              <label htmlFor={ids.supplier}>Šifra dobavljača</label>
              <input
                id={ids.supplier}
                className="payouts__code"
                value={supplierInput}
                inputMode="numeric"
                maxLength={10}
                autoComplete="off"
                onChange={(e) => setSupplierInput(e.target.value)}
              />
              <LookupButton
                label="Izaberi dobavljača"
                onClick={() => setLookup('supplier')}
                disabled={suppliers.suppliers.state !== 'ready'}
              />
              {/* Enter in Šifra dobavljača opens the table (a 🔍 pick does too). */}
              <button type="submit" hidden />
              <span className="payouts__bar-name" aria-live="polite">
                {suppliers.suppliers.state === 'error' ? (
                  <span className="payouts__note">
                    {suppliers.suppliers.message}{' '}
                    <button type="button" className="payouts__retry" onClick={suppliers.retry}>
                      Pokušaj ponovo
                    </button>
                  </span>
                ) : (
                  // The supplier whose table is shown: changes with the table, on Enter or a 🔍 pick.
                  queriedSupplier?.name
                )}
              </span>
              <StatusLine status={statuses.supplier ?? null} />
            </form>
            <ScreenGrid loadState={bySupplier.loadState} errorText={bySupplier.errorText} onRetry={bySupplier.retry}>
              <DataGrid
                label="Isplate dobavljaču"
                detail
                columns={SUPPLIER_COLUMNS}
                rows={bySupplier.items}
                getRowKey={paymentKey}
                selectedKey={supplierSelected}
                onSelect={(p) => setSupplierSelected(paymentKey(p))}
                exportName="isplate"
                xmlNames={{ root: 'payouts', row: 'payout' }}
                onPrint={(rows) => printSupplierReport(queriedSupplier, rows)}
                onMessage={(kind, text) => setTabStatus('supplier', { kind, text })}
                totals={AMOUNT_TOTALS}
              />
            </ScreenGrid>
          </>
        )}
      </main>

      <ScreenFooter />

      {lookup !== null && (
        <LookupDialog
          title="Dobavljači"
          icon="🧑‍💼"
          columns={SUPPLIER_LOOKUP_COLUMNS}
          rows={suppliers.items}
          getRowKey={supplierKey}
          initialKey={suppliers.find(lookupKey) ? lookupKey : null}
          onPick={(s) => {
            if (lookup === 'entry') {
              form.setSupplierCode(s.code)
            } else {
              // Picking a supplier here opens its table at once.
              setSupplierInput(s.code)
              openSupplier(s.code)
            }
            setLookup(null)
          }}
          onClose={closeLookup}
          exportName="dobavljaci"
          xmlNames={{ root: 'suppliers', row: 'supplier' }}
          onPrint={(rows) => print(<SupplierList rows={rows} />)}
        />
      )}

      {importOpen && (
        <ImportDialog
          title="Uvoz isplata"
          icon="📥"
          fields={PAYMENT_IMPORT_FIELDS}
          convert={paymentFromCells(suppliers.items, importDefaults, form.items)}
          duplicateKey={duplicateKey}
          onImport={runImport}
          onClose={closeImport}
          onPrint={print}
        />
      )}

      {/* Printed instead of the screen (see @media print in ScreenChrome.css). */}
      <section className="screen__print">{printJob}</section>
    </div>
  )
}
