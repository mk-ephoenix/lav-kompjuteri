import { useMemo, useState } from 'react'
import { DataGrid } from '../../components/DataGrid'
import { MOVEMENT_COLUMNS, MOVEMENT_TOTALS, movementKey } from './columns'
import { SAMPLE_MOVEMENTS, SAMPLE_SUPPLIERS } from './sampleData'
import { SupplierSplit } from './SupplierSplit'
import { previewStatus, type TabProps } from './tabProps'

// Tab "Pregled ambalaže": every packaging line of the selected supplier
// (crates issued and received on receipt notes and packaging documents).

export function BalanceTab({ status, onStatus }: TabProps) {
  const [supplierCode, setSupplierCode] = useState(SAMPLE_SUPPLIERS[0].code)
  const [rowKey, setRowKey] = useState<string | null>(null)
  const rows = useMemo(() => SAMPLE_MOVEMENTS.filter((m) => m.supplierCode === supplierCode), [supplierCode])

  return (
    <SupplierSplit
      heading="Zaduženje ambalaže"
      supplierCode={supplierCode}
      onSupplier={(s) => {
        setSupplierCode(s.code)
        setRowKey(null)
      }}
      status={status}
      onStatus={onStatus}
    >
      <section className="packaging-balance__detail" aria-label="Zaduženje dobavljača">
        <div className="screen__grid">
          <DataGrid
            label="Zaduženje dobavljača"
            detail
            columns={MOVEMENT_COLUMNS}
            rows={rows}
            getRowKey={movementKey}
            selectedKey={rowKey}
            onSelect={(m) => setRowKey(movementKey(m))}
            exportName="zaduzenje-ambalaze"
            xmlNames={{ root: 'packagingMovements', row: 'packagingMovement' }}
            onPrint={() => onStatus(previewStatus)}
            onMessage={(kind, text) => onStatus({ kind, text })}
            totals={MOVEMENT_TOTALS}
          />
        </div>
      </section>
    </SupplierSplit>
  )
}
