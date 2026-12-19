import { useMemo, useState, type ReactNode } from 'react'
import { DataGrid } from '../../components/DataGrid'
import { CheckField } from '../../components/FormFields'
import { StatusLine, type Status } from '../../components/ScreenChrome'
import { usePrintJob } from '../../hooks/usePrintJob'
import { PREVIEW_STATUS } from './preview'
import { PurchasePointSelect } from './PurchasePointSelect'
import { PURCHASE_POINTS } from './sampleData'
import { SubScreen } from './SubScreen'
import { PivotPrintout } from './SummaryPrintouts'
import { pivotColumns, pivotRows, pivotTotals, type PivotMeasure } from './summaries'

// "Otkupljene količine po proizvodjačima i vrstama voća" (kg) and
// "Otkupna vrednost po proizvodjačima i vrstama voća" (RSD): one row per
// supplier, one column per fruit, Ukupno za vrstu under them.

const TITLES: Record<PivotMeasure, string> = {
  kg: 'Otkupljene količine po proizvodjačima i vrstama voća',
  value: 'Otkupna vrednost po proizvodjačima i vrstama voća',
}

interface PivotScreenProps {
  measure: PivotMeasure
  onBack: () => void
}

export function PivotScreen({ measure, onBack }: PivotScreenProps) {
  const [pointId, setPointId] = useState(PURCHASE_POINTS[0].id)
  const [allSuppliers, setAllSuppliers] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [status, setStatus] = useState<Status | null>(null)

  const rows = useMemo(() => pivotRows(pointId, measure), [pointId, measure])
  const columns = useMemo(() => pivotColumns(pointId, measure), [pointId, measure])
  const totals = useMemo(() => pivotTotals(columns), [columns])
  const [printJob, print] = usePrintJob<ReactNode>()
  const preview = () => setStatus(PREVIEW_STATUS)
  // UI preview: prints the sample rows. Ticked: all suppliers from all purchase points.
  const printReport = () => {
    setStatus(null)
    print(<PivotPrintout measure={measure} purchasePointId={allSuppliers ? null : pointId} />)
  }

  return (
    <SubScreen
      icon={measure === 'kg' ? '⚖️' : '🧾'}
      title={TITLES[measure]}
      onBack={onBack}
      onPrint={printReport}
      printout={printJob}
    >
      <div className="reports-sub__bar">
        <PurchasePointSelect
          value={pointId}
          onChange={(id) => {
            setPointId(id)
            setSelected(null)
          }}
        />
        <CheckField label="Štampati sve dobavljače" checked={allSuppliers} onChange={setAllSuppliers} />
        <button type="button" className="reports__button" onClick={printReport}>
          Štampa
        </button>
        <StatusLine status={status} />
      </div>
      <div className="screen__grid reports-pivot">
        {/* Keyed by point: another point has other fruit columns. */}
        <DataGrid
          key={`${measure}-${pointId}`}
          label={TITLES[measure]}
          columns={columns}
          rows={rows}
          getRowKey={(r) => r.code}
          selectedKey={selected}
          onSelect={(r) => setSelected(r.code)}
          exportName={measure === 'kg' ? 'otkupljene-kolicine' : 'otkupna-vrednost'}
          xmlNames={{ root: 'suppliers', row: 'supplier' }}
          onPrint={preview}
          onMessage={(kind, text) => setStatus({ kind, text })}
          totals={totals}
        />
      </div>
    </SubScreen>
  )
}
