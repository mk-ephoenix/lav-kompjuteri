import { useMemo, useState } from 'react'
import { DataGrid } from '../../components/DataGrid'
import { ActionButton } from '../../components/ScreenChrome'
import { toIsoDate } from '../../utils/formatDate'
import { MOVEMENT_COLUMNS, MOVEMENT_TOTALS, movementKey } from './columns'
import { SAMPLE_OPENING, SAMPLE_PACKAGING, SAMPLE_SUPPLIERS, type PackagingMovement } from './sampleData'
import { SupplierSplit } from './SupplierSplit'
import { previewStatus, type TabProps } from './tabProps'

// Tab "Početno stanje": the opening packaging balance of the selected
// supplier, one row per packaging (document 1, today's date). Entering the
// numbers is still TODO (see the description); the buttons show the preview message.

export function OpeningTab({ status, onStatus }: TabProps) {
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
          <ActionButton icon="🖨️" label="Štampaj poc.st. (izdato)" onClick={preview} />
          <ActionButton icon="🖨️" label="Štampaj razduženje" onClick={preview} />
          <ActionButton icon="✔" label="Snimi" onClick={preview} primary />
          <ActionButton icon="✖" label="Briši" onClick={preview} danger />
        </div>
      </section>
    </SupplierSplit>
  )
}
