// Typed wrappers around the table reading methods on backend.App
// (backend/tableimport.go), used by import dialogs (components/ImportDialog.tsx).
import * as App from '../../wailsjs/go/backend/App'
import type { ImportTable } from '../types/tableImport'
import { call } from './errors'

/**
 * Lets the user pick an .xlsx, .csv or .txt file and returns its rows of text
 * cells. A cancelled dialog gives `fileName` "".
 */
export function openImportFile(): Promise<ImportTable> {
  return call(App.OpenImportFile())
}

/** Splits a pasted (tab-separated) table into rows, like a file is read. */
export async function parseImportText(text: string): Promise<string[][]> {
  // The generated type is Array<any>; Go returns [][]string.
  const rows: unknown[] = await call(App.ParseImportText(text))
  return rows.map((row) => (Array.isArray(row) ? row.map((cell) => String(cell)) : []))
}
