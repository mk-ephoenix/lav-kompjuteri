import { DataGrid } from '../../components/DataGrid'
import { PREVIEW_MESSAGE } from '../../components/PreviewNotice'
import { LABOR_COLUMNS, lineKey, OUTPUT_COLUMNS, PACKAGING_COLUMNS, type ItemTab } from './columns'
import type { LaborLine, OutputLine, PackagingLine, WorkOrder } from './sampleData'

// The red detail grid of a work order's item tab (Ambalaza, Rad or Ucinci),
// used on both tabs of the screen.

export type ItemLine = PackagingLine | LaborLine | OutputLine

interface ItemsGridProps {
  tab: ItemTab
  /** null: an order not created yet, so no rows. */
  order: WorkOrder | null
  selectedKey: string | null
  onSelect: (line: ItemLine) => void
  onMessage: (kind: 'info' | 'error', text: string) => void
}

export function ItemsGrid({ tab, order, selectedKey, onSelect, onMessage }: ItemsGridProps) {
  const common = {
    detail: true,
    getRowKey: lineKey,
    selectedKey,
    onPrint: () => onMessage('info', PREVIEW_MESSAGE),
    onMessage,
  }
  return (
    <div className="screen__grid work-order__grid">
      {tab === 'packaging' && (
        <DataGrid<PackagingLine>
          {...common}
          label="Ambalaža radnog naloga"
          columns={PACKAGING_COLUMNS}
          rows={order?.packaging ?? []}
          onSelect={onSelect}
          exportName="radni-nalog-ambalaza"
          xmlNames={{ root: 'packaging', row: 'item' }}
        />
      )}
      {tab === 'labor' && (
        <DataGrid<LaborLine>
          {...common}
          label="Rad na radnom nalogu"
          columns={LABOR_COLUMNS}
          rows={order?.labor ?? []}
          onSelect={onSelect}
          exportName="radni-nalog-rad"
          xmlNames={{ root: 'labor', row: 'item' }}
        />
      )}
      {tab === 'outputs' && (
        <DataGrid<OutputLine>
          {...common}
          label="Učinci radnog naloga"
          columns={OUTPUT_COLUMNS}
          rows={order?.outputs ?? []}
          onSelect={onSelect}
          exportName="radni-nalog-ucinci"
          xmlNames={{ root: 'outputs', row: 'item' }}
        />
      )}
    </div>
  )
}
