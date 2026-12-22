import { useCallback, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { createLedgerEntry, deleteLedgerEntry, listLedgerEntries, updateLedgerEntry } from '../api/turnoverLedger'
import { DataGrid } from '../components/DataGrid'
import { DateField } from '../components/DateField'
import { CheckField, TextField } from '../components/FormFields'
import {
  ActionButton,
  PrintedList,
  ScreenFooter,
  ScreenGrid,
  ScreenHeader,
  StatusLine,
  ToolbarButton,
  type Status,
} from '../components/ScreenChrome'
import { BackArrowIcon } from '../components/TileIcons'
import { usePrintJob } from '../hooks/usePrintJob'
import { useRecordList } from '../hooks/useRecordList'
import type { LedgerEntry } from '../types/turnoverLedger'
import { formatPrintDate, parseIsoDate, toIsoDate } from '../utils/formatDate'
import { parseDecimal } from '../utils/formatNumber'
import { KepPrintout } from './turnover-ledger/KepPrintout'
import { byBookOrder, entryKey, LEDGER_COLUMNS, LEDGER_PRINT_COLUMNS, LEDGER_TOTALS } from './turnover-ledger/ledger'
import { PrintDialog } from './turnover-ledger/PrintDialog'
import { usePurchasePoints } from './turnover-ledger/usePurchasePoints'
import './TurnoverLedgerScreen.css'

// Spec: docs/screens/turnover-ledger/DESCRIPTION.md and the screenshots next to it.
// KEP = "Knjiga evidencije prometa": one ledger per purchase point; the
// "Otkupno mesto" dropdown chooses whose entries the grid shows.

const TITLE = 'Knjiga evidencije prometa'

/** Form contents; amounts stay text while typing. */
interface Draft {
  /** "YYYY-MM-DD" */
  date: string
  description: string
  debit: string
  credit: string
  automatic: boolean
}

const freshDraft = (): Draft => ({
  date: toIsoDate(new Date()),
  description: '',
  debit: '0.00',
  credit: '0.00',
  automatic: false,
})

const draftFrom = (e: LedgerEntry): Draft => ({
  date: e.date,
  description: e.description,
  // No thousands separator in the input, so it can be edited as is.
  debit: e.debit.toFixed(2),
  credit: e.credit.toFixed(2),
  automatic: e.automatic,
})

/** An amount field: empty = 0; null if it isn't a number ≥ 0. */
const amountOf = (text: string) => (text.trim() === '' ? 0 : parseDecimal(text))

const NO_POINTS: Status = { kind: 'error', text: 'Najpre unesite otkupno mesto.' }

/** Before any purchase point is known: an empty ledger. */
const NO_ENTRIES = () => Promise.resolve<LedgerEntry[]>([])

interface TurnoverLedgerScreenProps {
  onBack: () => void
}

export function TurnoverLedgerScreen({ onBack }: TurnoverLedgerScreenProps) {
  const points = usePurchasePoints()
  // The point picked in the dropdown; until then (or if it is gone) the first one.
  const [pickedPointId, setPickedPointId] = useState(0)
  const pointId = points.items.some((p) => p.id === pickedPointId) ? pickedPointId : (points.items[0]?.id ?? 0)
  const point = points.items.find((p) => p.id === pointId) ?? null

  const load = useMemo(() => (pointId === 0 ? NO_ENTRIES : () => listLedgerEntries(pointId)), [pointId])
  const list = useRecordList<LedgerEntry, Draft>({
    load,
    getKey: entryKey,
    emptyDraft: freshDraft(),
    toDraft: draftFrom,
    fromDraft: (d, editing) => {
      // Same rules, order and texts as the Go side (backend/turnover_ledger.go), checked here first.
      if (pointId === 0) return 'Izaberite otkupno mesto.'
      if (!parseIsoDate(d.date)) return 'Unesite ispravan datum.'
      const description = d.description.trim()
      const debit = amountOf(d.debit)
      const credit = amountOf(d.credit)
      if (!d.automatic) {
        if (description === '') return 'Unesite opis knjiženja.'
        if (debit === null) return 'Zaduženje mora biti broj veći ili jednak nuli.'
        if (credit === null) return 'Razduženje mora biti broj veći ili jednak nuli.'
        if (Math.round(debit * 100) === 0 && Math.round(credit * 100) === 0) return 'Unesite zaduženje ili razduženje.'
      }
      // An automatic entry is computed by Go from the receipt notes; what is shown is sent anyway.
      return {
        id: editing?.id ?? 0,
        purchasePointId: pointId,
        purchasePointName: '',
        date: d.date,
        description,
        debit: debit ?? 0,
        credit: credit ?? 0,
        automatic: d.automatic,
      }
    },
    create: createLedgerEntry,
    update: (e) => updateLedgerEntry(e),
    remove: (e) => deleteLedgerEntry(e.id),
    messages: {
      saved: 'Knjiženje je sačuvano.',
      deleted: 'Knjiženje je obrisano.',
      selectFirst: 'Izaberite knjiženje u tabeli.',
      confirmDelete: (e) => `Obrisati knjiženje ${formatPrintDate(e.date)} ${e.description}?`,
    },
  })
  const { draft, setDraft, busy } = list
  // By date, then as entered, also after saving an entry with an earlier date.
  const items = useMemo(() => [...list.items].sort(byBookOrder), [list.items])

  const [printJob, print] = usePrintJob<ReactNode>()
  const [dialogOpen, setDialogOpen] = useState(false)
  const descriptionRef = useRef<HTMLTextAreaElement>(null)
  const ids = { point: useId(), date: useId(), description: useId() }

  const pointsReady = points.points.state === 'ready'
  const noPoints = pointsReady && points.items.length === 0
  // Novi / Snimi / Briši / Štampaj: only with a point and its loaded ledger.
  const enabled = pointsReady && pointId !== 0 && list.ready
  const locked = draft.automatic

  const startNew = () => {
    list.startNew(freshDraft())
    descriptionRef.current?.focus()
  }

  const changePoint = (id: number) => {
    setPickedPointId(id)
    // Another ledger: the form starts empty for it.
    list.startNew(freshDraft())
  }

  const printBook = (from: string, to: string) => {
    setDialogOpen(false)
    if (!point) return
    print(<KepPrintout pointName={point.name} from={from} to={to} entries={items} />)
  }
  const closeDialog = useCallback(() => setDialogOpen(false), [])

  // Before the ledger: the purchase points have to load first.
  const gridState = points.points.state === 'ready' ? list.loadState : points.points.state
  const gridError = points.points.state === 'error' ? 'Otkupna mesta nisu učitana.' : 'Knjiženja nisu učitana.'
  const gridRetry = points.points.state === 'error' ? points.retry : list.retryLoad

  return (
    <div className="screen kep">
      <ScreenHeader icon="📕" title={TITLE}>
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon="🖨️" label="Štampaj" disabled={!enabled} onClick={() => setDialogOpen(true)} />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>

      <main className="screen__main kep__main">
        <form className="kep__form" aria-label="Knjiženje" onSubmit={list.save}>
          <div className="kep__panel">
            <div className="form-field kep-field--point">
              <label htmlFor={ids.point}>Otkupno mesto</label>
              <span className="form-field__input">
                <select
                  id={ids.point}
                  value={pointId}
                  disabled={!pointsReady || noPoints}
                  onChange={(e) => changePoint(Number(e.target.value))}
                >
                  {pointId === 0 && <option value={0} />}
                  {points.items.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </span>
            </div>

            <div className="form-field kep-field--date">
              <label htmlFor={ids.date}>Datum knjizenja</label>
              <span className="form-field__input">
                <DateField id={ids.date} value={draft.date} onChange={(date) => setDraft((d) => ({ ...d, date }))} />
              </span>
            </div>

            <div className="form-field kep-field--description">
              <label htmlFor={ids.description}>Opis knjizenja</label>
              <span className="form-field__input">
                <textarea
                  id={ids.description}
                  ref={descriptionRef}
                  rows={3}
                  maxLength={200}
                  disabled={locked}
                  value={draft.description}
                  onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
                />
              </span>
            </div>

            <TextField
              label="Zaduzenje"
              value={draft.debit}
              onChange={(debit) => setDraft((d) => ({ ...d, debit }))}
              className="kep-field--amount kep-field--debit"
              amount
              maxLength={15}
              disabled={locked}
            />
            <TextField
              label="Razduzenje"
              value={draft.credit}
              onChange={(credit) => setDraft((d) => ({ ...d, credit }))}
              className="kep-field--amount kep-field--credit"
              amount
              maxLength={15}
              disabled={locked}
            />
            <CheckField
              label="Automatska obrada podataka za KEP"
              checked={draft.automatic}
              onChange={(automatic) => setDraft((d) => ({ ...d, automatic }))}
              className="kep__automatic"
            />
          </div>

          <div className="screen__actions">
            <ActionButton icon="📄" label="Novi" onClick={startNew} disabled={busy || !enabled} />
            <ActionButton icon="✔" label="Snimi" type="submit" primary disabled={busy || !enabled} />
            <ActionButton icon="✖" label="Briši" onClick={list.remove} danger disabled={busy || !enabled} />
            <StatusLine status={noPoints ? NO_POINTS : list.status} />
          </div>
        </form>

        <ScreenGrid loadState={gridState} errorText={gridError} onRetry={gridRetry}>
          <DataGrid
            label="Knjiženja"
            dark
            columns={LEDGER_COLUMNS}
            rows={items}
            getRowKey={entryKey}
            selectedKey={list.editingKey}
            onSelect={list.selectRecord}
            exportName="kep"
            xmlNames={{ root: 'turnoverLedger', row: 'entry' }}
            onPrint={(rows) =>
              print(<PrintedList title={TITLE} columns={LEDGER_PRINT_COLUMNS} rows={rows} getKey={entryKey} />)
            }
            onMessage={(kind, text) => list.setStatus({ kind, text })}
            totals={LEDGER_TOTALS}
          />
        </ScreenGrid>
      </main>

      <ScreenFooter />

      {dialogOpen && <PrintDialog onPrint={printBook} onClose={closeDialog} />}

      {/* Printed instead of the screen (see @media print in ScreenChrome.css). */}
      <section className="screen__print">{printJob}</section>
    </div>
  )
}
