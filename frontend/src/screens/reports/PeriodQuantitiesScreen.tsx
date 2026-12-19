import { useId, useState, type ReactNode } from 'react'
import { DataGrid } from '../../components/DataGrid'
import { DateField } from '../../components/DateField'
import { FilterBar } from '../../components/FilterBar'
import { StatusLine, type Status } from '../../components/ScreenChrome'
import { usePrintJob } from '../../hooks/usePrintJob'
import { PeriodPrintout } from './MainPrintouts'
import { parseIsoDate, toIsoDate } from '../../utils/formatDate'
import { defaultPeriod, PERIOD_ERROR, PREVIEW_STATUS } from './preview'
import { PurchasePointSelect } from './PurchasePointSelect'
import { PURCHASE_POINTS } from './sampleData'
import { SubScreen } from './SubScreen'
import { KIND_OPTIONS, PERIOD_COLUMNS, periodRows, type PeriodRow, type SupplierKind } from './summaries'

// "Otkupljene količine u periodu": period, supplier kind and purchase point,
// Prikaži fills the grid (one row per fruit), Štampa prints it.

const TITLE = 'Otkupljene količine u periodu'

interface PeriodQuantitiesScreenProps {
  onBack: () => void
}

export function PeriodQuantitiesScreen({ onBack }: PeriodQuantitiesScreenProps) {
  const [period, setPeriod] = useState(() => defaultPeriod(toIsoDate(new Date())))
  const [kind, setKind] = useState<SupplierKind>('farmers')
  const [pointId, setPointId] = useState(PURCHASE_POINTS[0].id)
  // Empty until Prikaži.
  const [rows, setRows] = useState<PeriodRow[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [status, setStatus] = useState<Status | null>(null)
  const ids = { from: useId(), to: useId() }

  /** The period's problem, if any. */
  const periodProblem = (): Status | null => {
    if (!parseIsoDate(period.from) || !parseIsoDate(period.to)) return { kind: 'error', text: 'Unesite ispravan datum.' }
    return period.from > period.to ? PERIOD_ERROR : null
  }

  const show = () => {
    const problem = periodProblem()
    setStatus(problem)
    if (problem) return
    // Preview: sample rows instead of a binding.
    setRows(periodRows({ ...period, kind, purchasePointId: pointId }))
    setSelected(null)
  }

  const preview = () => setStatus(periodProblem() ?? PREVIEW_STATUS)
  const [printJob, print] = usePrintJob<ReactNode>()
  // UI preview: prints the sample rows of the period, kind and point set above.
  const printReport = () => {
    const problem = periodProblem()
    setStatus(problem)
    if (!problem) print(<PeriodPrintout {...period} kind={kind} purchasePointId={pointId} printedOn={new Date()} />)
  }

  return (
    <SubScreen icon="📅" title={TITLE} onBack={onBack} onPrint={printReport} printout={printJob}>
      <div className="reports-sub__bar">
        <div className="reports__dates reports__dates--row">
          <label htmlFor={ids.from}>Od datuma</label>
          <DateField id={ids.from} value={period.from} onChange={(from) => setPeriod((p) => ({ ...p, from }))} />
          <label htmlFor={ids.to}>Do datuma</label>
          <DateField id={ids.to} value={period.to} onChange={(to) => setPeriod((p) => ({ ...p, to }))} />
        </div>
        <FilterBar options={KIND_OPTIONS} value={kind} onChange={setKind} className="reports__kind" />
        <PurchasePointSelect value={pointId} onChange={setPointId} stacked />
        <button type="button" className="reports__button" onClick={show}>
          Prikaži
        </button>
        <button type="button" className="reports__button" onClick={printReport}>
          Štampa
        </button>
        <StatusLine status={status} />
      </div>
      <div className="screen__grid">
        <DataGrid
          label={TITLE}
          dark
          columns={PERIOD_COLUMNS}
          rows={rows}
          getRowKey={(r) => String(r.fruitId)}
          selectedKey={selected === null ? null : String(selected)}
          onSelect={(r) => setSelected(r.fruitId)}
          exportName="otkupljene-kolicine-u-periodu"
          xmlNames={{ root: 'fruits', row: 'fruit' }}
          onPrint={preview}
          onMessage={(kind, text) => setStatus({ kind, text })}
        />
      </div>
    </SubScreen>
  )
}
