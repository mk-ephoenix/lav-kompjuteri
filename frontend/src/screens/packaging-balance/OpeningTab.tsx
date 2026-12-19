import { useMemo, useState } from 'react'
import { DataGrid } from '../../components/DataGrid'
import { ActionButton } from '../../components/ScreenChrome'
import { toIsoDate } from '../../utils/formatDate'
import { MOVEMENT_COLUMNS, MOVEMENT_TOTALS, movementKey } from './columns'
import { SAMPLE_OPENING, SAMPLE_PACKAGING, SAMPLE_SUPPLIERS, type PackagingMovement } from './sampleData'
import { ReversPrintout, type ReversLine } from './Printouts'
import { SupplierSplit } from './SupplierSplit'
import { previewStatus, type TabProps } from './tabProps'

// Tab "Početno stanje": the opening packaging balance of the selected
// supplier, one row per packaging (document 1, today's date). Entering the
// numbers is still TODO (see the description); Snimi and Briši show the
// preview message. The two Štampaj buttons print a revers: the packaging
// issued (new + old) or returned (received new + old), rows with 0 left out;
// with none, the selected row.

export function OpeningTab({ status, onStatus, print }: TabProps) {
  const [supplierCode, setSupplierCode] = useState(SAMPLE_SUPPLIERS[0].code)
  const [rowKey, setRowKey] = useState<string | null>(null)
  const [today] = useState(() => toIsoDate(new Date()))

  const rows = useMemo<PackagingMovement[]>(() => {
    const opening = SAMPLE_OPENING[supplierCode] ?? {}
    return SAMPLE_PACKAGING.map((packagingName, i) => {
      const [newIssued, newReceived, oldIssued, oldReceived] = opening[packagingName] ?? [0, 0, 0, 0]
      return { id: i + 1, supplierCode, document: '1', date: today, packagingName, newIssued, newReceived, oldIssued, oldReceived }
    })
  }, [supplierCode, today])

  const preview = () => onStatus(previewStatus)

  const printRevers = (kind: 'opening' | 'returned') => {
    const supplier = SAMPLE_SUPPLIERS.find((s) => s.code === supplierCode)
    if (!supplier) return
    const quantity = (m: PackagingMovement) => (kind === 'opening' ? m.newIssued + m.oldIssued : m.newReceived + m.oldReceived)
    const toLine = (m: PackagingMovement): ReversLine => ({ packagingName: m.packagingName, quantity: quantity(m) })
    let lines = rows.filter((m) => quantity(m) > 0).map(toLine)
    if (lines.length === 0) lines = rows.filter((m) => movementKey(m) === rowKey).map(toLine)
    onStatus(null)
    print(<ReversPrintout supplier={supplier} kind={kind} lines={lines} date={today} />)
  }

  return (
    <SupplierSplit
      heading="Unos početnog stanja ambalaže"
      supplierCode={supplierCode}
      onSupplier={(s) => {
        setSupplierCode(s.code)
        setRowKey(null)
      }}
      status={status}
      onStatus={onStatus}
    >
      <section className="packaging-balance__detail" aria-label="Početno stanje dobavljača">
        <div className="screen__grid">
          <DataGrid
            label="Početno stanje dobavljača"
            detail
            columns={MOVEMENT_COLUMNS}
            rows={rows}
            getRowKey={movementKey}
            selectedKey={rowKey}
            onSelect={(m) => setRowKey(movementKey(m))}
            exportName="pocetno-stanje-ambalaze"
            xmlNames={{ root: 'openingBalances', row: 'openingBalance' }}
            onPrint={preview}
            onMessage={(kind, text) => onStatus({ kind, text })}
            totals={MOVEMENT_TOTALS}
          />
        </div>
        <div className="packaging-balance__opening-actions">
          <ActionButton icon="🖨️" label="Štampaj poc.st. (izdato)" onClick={() => printRevers('opening')} />
          <ActionButton icon="🖨️" label="Štampaj razduženje" onClick={() => printRevers('returned')} />
          <ActionButton icon="✔" label="Snimi" onClick={preview} primary />
          <ActionButton icon="✖" label="Briši" onClick={preview} danger />
        </div>
      </section>
    </SupplierSplit>
  )
}
