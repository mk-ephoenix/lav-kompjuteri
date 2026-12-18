import type { GridColumn, GridTotals } from '../../components/DataGrid'
import type { PrintColumn } from '../../components/ScreenChrome'
import type { LedgerEntry } from '../../types/turnoverLedger'
import { formatPrintDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'

// Grid columns, totals and sums of the KEP screen
// (docs/screens/turnover-ledger/DESCRIPTION.md, "Grid").

export const entryKey = (e: LedgerEntry) => String(e.id)

/** The book's order: by date, then in the order the entries were entered (id). */
export const byBookOrder = (a: LedgerEntry, b: LedgerEntry) =>
  a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id

/** Sums of Zaduzenje and Razduzenje, rounded to 2 decimals. */
export function sumEntries(entries: LedgerEntry[]): { debit: number; credit: number } {
  const debit = entries.reduce((s, e) => s + e.debit, 0)
  const credit = entries.reduce((s, e) => s + e.credit, 0)
  return { debit: Math.round(debit * 100) / 100, credit: Math.round(credit * 100) / 100 }
}

export const LEDGER_COLUMNS: GridColumn<LedgerEntry>[] = [
  {
    id: 'date',
    label: 'Datum knjizenja',
    width: 100,
    value: (e) => formatPrintDate(e.date),
    sortValue: (e) => Date.parse(e.date),
  },
  // No width: Opis knjizenja takes the rest of the grid's width.
  { id: 'description', label: 'Opis knjizenja', value: (e) => e.description },
  {
    id: 'debit',
    label: 'Zaduzenje',
    width: 135,
    align: 'right',
    value: (e) => formatDecimal(e.debit),
    sortValue: (e) => e.debit,
  },
  {
    id: 'credit',
    label: 'Razduzenje',
    width: 145,
    align: 'right',
    value: (e) => formatDecimal(e.credit),
    sortValue: (e) => e.credit,
  },
]

/** "Ukupno:" under the grid: the sums of the rows shown. */
export const LEDGER_TOTALS: GridTotals<LedgerEntry> = {
  label: 'Ukupno:',
  values: (rows) => {
    const sums = sumEntries(rows)
    return { debit: formatDecimal(sums.debit), credit: formatDecimal(sums.credit) }
  },
}

/** The grid's "Print...": the list layout (COMMON, Printing). */
export const LEDGER_PRINT_COLUMNS: PrintColumn<LedgerEntry>[] = LEDGER_COLUMNS.map((c) => ({
  label: c.label,
  value: c.value,
  numeric: c.align === 'right',
}))
