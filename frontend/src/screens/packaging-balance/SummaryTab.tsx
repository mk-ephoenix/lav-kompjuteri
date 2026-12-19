import { useId, useState } from 'react'
import { DataGrid } from '../../components/DataGrid'
import { DateField } from '../../components/DateField'
import { StatusLine } from '../../components/ScreenChrome'
import { SUMMARY_COLUMNS, summaryKey } from './columns'
import { SAMPLE_PACKAGING, SAMPLE_SUMMARY } from './sampleData'
import { previewStatus, type TabProps } from './tabProps'

// Tab "Ambalaza zbirno stanje": per supplier and packaging, the crates issued
// and received between Od and do. In the preview the rows are fixed; changing
// a filter would load them again, so it shows the preview message.

/** Od, do (YYYY-MM-DD or '') and Vrsta ambalaze ('' = all). */
export interface SummaryFilter {
  from: string
  to: string
  packaging: string
}

interface SummaryTabProps extends TabProps {
  /** Kept by the screen, so the toolbar's Štampaj prints this period. */
  filter: SummaryFilter
  onFilter: (filter: SummaryFilter) => void
}

export function SummaryTab({ filter, onFilter, status, onStatus }: SummaryTabProps) {
  const { from, to, packaging } = filter
  const [rowKey, setRowKey] = useState<string | null>(null)
  const ids = { from: useId(), to: useId(), packaging: useId() }

  const changed = (key: keyof SummaryFilter) => (value: string) => {
    onFilter({ ...filter, [key]: value })
    onStatus(previewStatus)
  }

  return (
    <div className="packaging-balance__summary">
      <div className="packaging-balance__filters">
        <label htmlFor={ids.from}>Od</label>
        <DateField id={ids.from} value={from} onChange={changed('from')} />
        <label htmlFor={ids.to}>do</label>
        <DateField id={ids.to} value={to} onChange={changed('to')} />
        <label htmlFor={ids.packaging} className="packaging-balance__filter-gap">
          Vrsta ambalaze
        </label>
        <select id={ids.packaging} value={packaging} onChange={(e) => changed('packaging')(e.target.value)}>
          <option value="" />
          {SAMPLE_PACKAGING.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <StatusLine status={status} />
      </div>
      <div className="screen__grid">
        <DataGrid
          label="Ambalaza zbirno stanje"
          columns={SUMMARY_COLUMNS}
          rows={SAMPLE_SUMMARY}
          getRowKey={summaryKey}
          selectedKey={rowKey}
          onSelect={(r) => setRowKey(summaryKey(r))}
          exportName="ambalaza-zbirno-stanje"
          xmlNames={{ root: 'packagingSummary', row: 'packagingSummaryRow' }}
          onPrint={() => onStatus(previewStatus)}
          onMessage={(kind, text) => onStatus({ kind, text })}
        />
      </div>
    </div>
  )
}
