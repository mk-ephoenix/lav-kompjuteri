// Typed wrapper around the Excel export on backend.App (backend/tableexport.go),
// used by the grids' "Export table to Excel..." (components/DataGrid.tsx).
import * as App from '../../wailsjs/go/backend/App'
import type { TableData } from '../utils/exportTable'
import { call } from './errors'

/**
 * Asks where to save (proposing `fileName`, e.g. "dobavljaci.xlsx") and writes
 * the table as an .xlsx file. Formatted amounts in `numeric` columns become
 * numbers; everything else stays text. Resolves with the saved file's name,
 * or "" if the dialog was cancelled.
 */
export function exportExcel(fileName: string, title: string, table: TableData, numeric: boolean[]): Promise<string> {
  return call(App.ExportExcel(fileName, { title, headers: table.headers, rows: table.rows, numeric }))
}
