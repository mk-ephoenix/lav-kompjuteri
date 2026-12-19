import type { GridColumn } from '../../components/DataGrid'
import type { ScreenTab } from '../../components/ScreenTabs'
import { formatGridDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'
import type { LaborLine, OutputLine, PackagingLine, WorkOrder } from './sampleData'

// Grid columns and item tabs of the Radni nalog screen
// (docs/screens/work-order/DESCRIPTION.md); widths as in the old app.

export type ItemTab = 'packaging' | 'labor' | 'outputs'

/** The work order's item tabs, labels as in the old app. */
export const ITEM_TABS: readonly ScreenTab<ItemTab>[] = [
  { id: 'packaging', label: 'Ambalaza' },
  { id: 'labor', label: 'Rad' },
  { id: 'outputs', label: 'Ucinci' },
]

export const lineKey = (line: { id: number }) => String(line.id)
export const orderKey = (o: WorkOrder) => String(o.number)

function decimal<T>(id: string, label: string, width: number | undefined, get: (row: T) => number): GridColumn<T> {
  return { id, label, width, align: 'right', value: (row) => formatDecimal(get(row)), sortValue: get }
}

export const ORDER_COLUMNS: GridColumn<WorkOrder>[] = [
  {
    id: 'number',
    label: 'Broj radnog naloga',
    width: 115,
    align: 'right',
    value: (o) => String(o.number),
    sortValue: (o) => o.number,
  },
  {
    id: 'startDate',
    label: 'Datum',
    width: 125,
    align: 'right',
    value: (o) => formatGridDate(o.startDate),
    sortValue: (o) => Date.parse(o.startDate),
  },
  { id: 'type', label: 'Tip radnog naloga', width: 125, value: (o) => o.type },
]

export const PACKAGING_COLUMNS: GridColumn<PackagingLine>[] = [
  { id: 'packagingName', label: 'Naziv ambalaze', value: (l) => l.packagingName },
  { id: 'quantity', label: 'Kolicina', width: 185, align: 'right', value: (l) => String(l.quantity), sortValue: (l) => l.quantity },
]

export const LABOR_COLUMNS: GridColumn<LaborLine>[] = [
  decimal('workers', 'Broj radnika', 200, (l) => l.workers),
  decimal('hourlyRate', 'Cena sata', 180, (l) => l.hourlyRate),
  decimal('hours', 'Broj sati', 215, (l) => l.hours),
  decimal('totalHours', 'Ukupan broj sati', undefined, (l) => l.totalHours),
]

export const OUTPUT_COLUMNS: GridColumn<OutputLine>[] = [
  { id: 'fruitName', label: 'Naziv artikla', value: (l) => l.fruitName },
  decimal('quantity', 'Kolicina', 185, (l) => l.quantity),
]
