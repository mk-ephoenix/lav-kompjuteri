import type { GridColumn, GridTotals } from '../../components/DataGrid'
import { formatPrintDate } from '../../utils/formatDate'
import type { BalanceSupplier, PackagingMovement, PackagingSummaryRow } from './sampleData'

// Grid columns of the Ambalaža - pregled screen
// (docs/screens/packaging-balance/DESCRIPTION.md). Dates are dd.mm.gggg.

export const supplierKey = (s: BalanceSupplier) => s.code
export const movementKey = (m: PackagingMovement) => String(m.id)
export const summaryKey = (r: PackagingSummaryRow) => String(r.rowNumber)

const dateSort = (iso: string) => (iso === '' ? 0 : Date.parse(iso))

const count = (id: keyof PackagingMovement & string, label: string, width: number, get: (m: PackagingMovement) => number): GridColumn<PackagingMovement> => ({
  id,
  label,
  width,
  align: 'right',
  value: (m) => String(get(m)),
  sortValue: get,
})

/** The suppliers on "Pregled ambalaže" and "Početno stanje"; Adresa fills. */
export const SUPPLIER_COLUMNS: GridColumn<BalanceSupplier>[] = [
  { id: 'code', label: 'Šifra', width: 60, value: (s) => s.code, sortValue: (s) => Number(s.code) },
  { id: 'name', label: 'Ime i prezime', width: 190, value: (s) => s.name },
  { id: 'address', label: 'Adresa', value: (s) => s.address },
]

/** The suppliers in the Sifra dobavljača lookup: every column has a width. */
export const SUPPLIER_LOOKUP_COLUMNS: GridColumn<BalanceSupplier>[] = [
  { id: 'code', label: 'Šifra', width: 60, value: (s) => s.code, sortValue: (s) => Number(s.code) },
  { id: 'name', label: 'Ime i prezime', width: 220, value: (s) => s.name },
  { id: 'address', label: 'Adresa', width: 150, value: (s) => s.address },
  { id: 'city', label: 'Mesto', width: 110, value: (s) => s.city },
]

const documentColumn: GridColumn<PackagingMovement> = { id: 'document', label: 'Dok.', width: 70, value: (m) => m.document }
const dateColumn: GridColumn<PackagingMovement> = {
  id: 'date',
  label: 'Datum',
  width: 82,
  align: 'right',
  value: (m) => formatPrintDate(m.date),
  sortValue: (m) => dateSort(m.date),
}
const packagingColumn: GridColumn<PackagingMovement> = { id: 'packagingName', label: 'Ambalaza', value: (m) => m.packagingName }

/** "Pregled ambalaže" and "Početno stanje": one supplier's packaging lines. */
export const MOVEMENT_COLUMNS: GridColumn<PackagingMovement>[] = [
  documentColumn,
  dateColumn,
  packagingColumn,
  count('newIssued', 'Izdato novih', 80, (m) => m.newIssued),
  count('newReceived', 'Priml. novih', 80, (m) => m.newReceived),
  count('oldIssued', 'Izdato starih', 80, (m) => m.oldIssued),
  count('oldReceived', 'Prim. starih', 80, (m) => m.oldReceived),
]

const sum = (rows: PackagingMovement[], get: (m: PackagingMovement) => number) => String(rows.reduce((s, m) => s + get(m), 0))

export const MOVEMENT_TOTALS: GridTotals<PackagingMovement> = {
  label: 'UKUPNO',
  values: (rows) => ({
    newIssued: sum(rows, (m) => m.newIssued),
    newReceived: sum(rows, (m) => m.newReceived),
    oldIssued: sum(rows, (m) => m.oldIssued),
    oldReceived: sum(rows, (m) => m.oldReceived),
  }),
}

/** "Izdavanje ambalaže" (issued) / "Prijem ambalaže" (received): one document's lines. */
export function documentColumns(issue: boolean): GridColumn<PackagingMovement>[] {
  return [
    { ...documentColumn, width: 82 },
    { ...dateColumn, width: 110 },
    packagingColumn,
    issue
      ? count('newIssued', 'Izdato novih', 130, (m) => m.newIssued)
      : count('newReceived', 'Prim. novih', 130, (m) => m.newReceived),
  ]
}

export function documentTotals(issue: boolean): GridTotals<PackagingMovement> {
  return {
    label: 'UKUPNO',
    values: (rows) =>
      issue ? { newIssued: sum(rows, (m) => m.newIssued) } : { newReceived: sum(rows, (m) => m.newReceived) },
  }
}

/** "Ambalaza zbirno stanje"; Ime fills. */
export const SUMMARY_COLUMNS: GridColumn<PackagingSummaryRow>[] = [
  { id: 'rowNumber', label: 'RBR', width: 70, align: 'right', value: (r) => String(r.rowNumber), sortValue: (r) => r.rowNumber },
  {
    id: 'supplierCode',
    label: 'Šifra dobavljača',
    width: 115,
    align: 'right',
    value: (r) => r.supplierCode,
    sortValue: (r) => Number(r.supplierCode),
  },
  { id: 'supplierName', label: 'Ime', value: (r) => r.supplierName },
  { id: 'packagingName', label: 'Naziv ambalaže', width: 260, value: (r) => r.packagingName },
  { id: 'issued', label: 'Ukupno izdato', width: 130, align: 'right', value: (r) => String(r.issued), sortValue: (r) => r.issued },
  {
    id: 'received',
    label: 'Ukupno primljeno',
    width: 130,
    align: 'right',
    value: (r) => String(r.received),
    sortValue: (r) => r.received,
  },
  {
    id: 'difference',
    label: 'Razlika',
    width: 110,
    align: 'right',
    value: (r) => String(r.issued - r.received),
    sortValue: (r) => r.issued - r.received,
  },
]
