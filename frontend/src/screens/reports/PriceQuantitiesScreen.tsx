import { useMemo, useState, type ReactNode } from 'react'
import { DataGrid } from '../../components/DataGrid'
import { StatusLine, type Status } from '../../components/ScreenChrome'
import { usePrintJob } from '../../hooks/usePrintJob'
import { PricesPrintout } from './MainPrintouts'
import { PREVIEW_STATUS } from './preview'
import { SubScreen } from './SubScreen'
import { PRICE_COLUMNS, PRICE_GROUPS, priceRows } from './summaries'

// "Otkupljene količine po proizvodjačima i trenutnim cenama", titled
// "Količine po otkupnim cenama": one row per supplier, fruit and price,
// grouped by supplier under a collapsible heading `<NAME> (<code>)`.

interface PriceQuantitiesScreenProps {
  onBack: () => void
}

export function PriceQuantitiesScreen({ onBack }: PriceQuantitiesScreenProps) {
  const rows = useMemo(() => priceRows(), [])
  const [selected, setSelected] = useState<string | null>(null)
  const [status, setStatus] = useState<Status | null>(null)
  const preview = () => setStatus(PREVIEW_STATUS)
  const [printJob, print] = usePrintJob<ReactNode>()
  // UI preview: prints the sample rows, every supplier (collapsed or not).
  const printReport = () => {
    setStatus(null)
    print(<PricesPrintout />)
  }

  return (
    <SubScreen icon="📊" title="Količine po otkupnim cenama" onBack={onBack} onPrint={printReport} printout={printJob}>
      <div className="reports-sub__bar reports-sub__bar--status">
        <StatusLine status={status} />
      </div>
      <div className="screen__grid reports-prices">
        <DataGrid
          label="Količine po otkupnim cenama"
          columns={PRICE_COLUMNS}
          rows={rows}
          getRowKey={(r) => r.key}
          selectedKey={selected}
          onSelect={(r) => setSelected(r.key)}
          exportName="kolicine-po-cenama"
          xmlNames={{ root: 'quantities', row: 'quantity' }}
          onPrint={preview}
          onMessage={(kind, text) => setStatus({ kind, text })}
          groupBy={PRICE_GROUPS}
        />
      </div>
    </SubScreen>
  )
}
