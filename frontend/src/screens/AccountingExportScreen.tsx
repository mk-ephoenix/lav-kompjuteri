import { useId, useMemo, useState } from 'react'
import { DataGrid } from '../components/DataGrid'
import { DateField } from '../components/DateField'
import { FilterBar, type FilterOption } from '../components/FilterBar'
import { PREVIEW_MESSAGE, PreviewNotice } from '../components/PreviewNotice'
import {
  ActionButton,
  ScreenFooter,
  ScreenHeader,
  StatusLine,
  ToolbarButton,
  type Status,
} from '../components/ScreenChrome'
import { BackArrowIcon } from '../components/TileIcons'
import { EXPORT_COLUMNS, SAMPLE_ROWS, type ExportFilter, type ExportRow } from './accounting-export/sampleData'
import './AccountingExportScreen.css'

// Spec: docs/screens/accounting-export/DESCRIPTION.md and the screenshot next to it.
// UI preview: the grid shows sample rows from the start and the filter bar
// filters them; Prikaži, Prenesi and printing only report PREVIEW_MESSAGE.

const FILTERS: readonly FilterOption<ExportFilter>[] = [
  { id: 'all', label: 'Prikazi sve' },
  { id: 'farmers', label: 'Prikaži samo polj. proizvođače' },
  { id: 'companies', label: 'Prikaži samo firme' },
]

const rowKey = (r: ExportRow) => String(r.no)

export function AccountingExportScreen({ onBack }: { onBack: () => void }) {
  const [from, setFrom] = useState('2026-12-01')
  const [to, setTo] = useState('2026-12-15')
  const [filter, setFilter] = useState<ExportFilter>('all')
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [status, setStatus] = useState<Status | null>(null)
  const ids = { from: useId(), to: useId() }

  const rows = useMemo(
    () => (filter === 'all' ? SAMPLE_ROWS : SAMPLE_ROWS.filter((r) => r.company === (filter === 'companies'))),
    [filter],
  )
  const notYet = () => setStatus({ kind: 'info', text: PREVIEW_MESSAGE })

  return (
    <div className="screen accounting-export">
      <ScreenHeader icon="📚" title="Prenos u knjigovodstvo">
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>
      <PreviewNotice />

      <main className="screen__main accounting-export__main">
        <div className="accounting-export__bar">
          <div className="accounting-export__dates">
            <label htmlFor={ids.from}>Od datuma</label>
            <DateField id={ids.from} value={from} onChange={setFrom} />
            <label htmlFor={ids.to}>Do datuma</label>
            <DateField id={ids.to} value={to} onChange={setTo} />
          </div>
          <FilterBar options={FILTERS} value={filter} onChange={setFilter} className="accounting-export__filter" />
          <div className="accounting-export__buttons">
            <ActionButton icon="🔎" label="Prikaži" onClick={notYet} />
            <ActionButton icon="📤" label="Prenesi" onClick={notYet} primary />
          </div>
        </div>
        <div className="accounting-export__status">
          <StatusLine status={status} />
        </div>

        <div className="screen__grid">
          <DataGrid
            label="Dokumenti za prenos"
            dark
            columns={EXPORT_COLUMNS}
            rows={rows}
            getRowKey={rowKey}
            selectedKey={selectedKey}
            onSelect={(r) => setSelectedKey(rowKey(r))}
            exportName="prenos-u-knjigovodstvo"
            xmlNames={{ root: 'accountingExport', row: 'document' }}
            onPrint={notYet}
            onMessage={(kind, text) => setStatus({ kind, text })}
          />
        </div>
      </main>

      <ScreenFooter />
    </div>
  )
}
