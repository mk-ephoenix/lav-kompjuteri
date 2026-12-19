import type { ReactNode } from 'react'
import { DataGrid } from '../../components/DataGrid'
import { StatusLine } from '../../components/ScreenChrome'
import { SUPPLIER_COLUMNS, supplierKey } from './columns'
import { SAMPLE_SUPPLIERS, type BalanceSupplier } from './sampleData'
import { previewStatus, type TabProps } from './tabProps'

// Layout of the tabs "Pregled ambalaže" and "Početno stanje": a red italic
// heading, the suppliers left, a green arrow, and the selected supplier's
// packaging (children) right.


interface SupplierSplitProps extends Omit<TabProps, 'print'> {
  heading: string
  supplierCode: string
  onSupplier: (s: BalanceSupplier) => void
  children: ReactNode
}

export function SupplierSplit({ heading, supplierCode, onSupplier, status, onStatus, children }: SupplierSplitProps) {
  return (
    <div className="packaging-balance__split-tab">
      <div className="packaging-balance__head">
        <h2 className="packaging-balance__heading">{heading}</h2>
        <StatusLine status={status} />
      </div>
      <div className="packaging-balance__split">
        <section className="packaging-balance__suppliers" aria-label="Dobavljači">
          <div className="screen__grid">
            <DataGrid
              label="Dobavljači"
              columns={SUPPLIER_COLUMNS}
              rows={SAMPLE_SUPPLIERS}
              getRowKey={supplierKey}
              selectedKey={supplierCode}
              onSelect={(s) => {
                onSupplier(s)
                onStatus(null)
              }}
              exportName="dobavljaci"
              xmlNames={{ root: 'suppliers', row: 'supplier' }}
              onPrint={() => onStatus(previewStatus)}
              onMessage={(kind, text) => onStatus({ kind, text })}
            />
          </div>
        </section>
        <span className="packaging-balance__arrow" aria-hidden="true">
          ➡
        </span>
        {children}
      </div>
    </div>
  )
}
