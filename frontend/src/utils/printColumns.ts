import type { GridColumn } from '../components/DataGrid'
import type { PrintColumn } from '../components/ScreenChrome'

/** A grid's "Print..." uses its own columns (numbers right-aligned). */
export function printColumns<T>(columns: GridColumn<T>[]): PrintColumn<T>[] {
  return columns.map((c) => ({ label: c.label, value: c.value, numeric: c.align === 'right' }))
}
