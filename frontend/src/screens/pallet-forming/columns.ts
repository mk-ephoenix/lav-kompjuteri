import type { GridColumn, GridTotals } from '../../components/DataGrid'
import type { FreeReceiptNote, FreeReceiptNoteItem, Pallet, PalletItem } from '../../types/pallet'
import { formatGridDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'

// Grid columns of the Formiranje paleta screen
// (docs/screens/pallet-forming/DESCRIPTION.md); widths as in the old app.

export const noteKey = (n: FreeReceiptNote) => String(n.id)
export const freeItemKey = (it: FreeReceiptNoteItem) => String(it.id)
export const palletItemKey = (it: PalletItem) => String(it.id)
export const palletKey = (p: Pallet) => String(p.id)

const dateSort = (iso: string) => (iso === '' ? 0 : Date.parse(iso))
const round2 = (n: number) => Math.round(n * 100) / 100

function date<T>(width: number, iso: (row: T) => string): GridColumn<T> {
  return {
    id: 'date',
    label: 'Datum',
    width,
    align: 'right',
    value: (row) => formatGridDate(iso(row)),
    sortValue: (row) => dateSort(iso(row)),
  }
}

function decimal<T>(id: string, label: string, width: number, get: (row: T) => number): GridColumn<T> {
  return { id, label, width, align: 'right', value: (row) => formatDecimal(get(row)), sortValue: get }
}

function whole<T>(id: string, label: string, width: number, get: (row: T) => number): GridColumn<T> {
  return { id, label, width, align: 'right', value: (row) => String(get(row)), sortValue: get }
}

/** Left: the receipt notes with a free item of the fruit. */
export const NOTE_COLUMNS: GridColumn<FreeReceiptNote>[] = [
  { id: 'number', label: 'Broj otk. lista', width: 90, align: 'right', value: (n) => n.number },
  date(75, (n) => n.date),
  { id: 'supplierName', label: 'Dobavljac', value: (n) => n.supplierName },
]

/** Bottom: the selected note's free items of the fruit. */
export const FREE_ITEM_COLUMNS: GridColumn<FreeReceiptNoteItem>[] = [
  { id: 'fruitName', label: 'Naziv', value: (it) => it.fruitName },
  decimal('price', 'Cena', 75, (it) => it.price),
  decimal('gross', 'Bruto', 75, (it) => it.gross),
  decimal('net', 'Neto', 75, (it) => it.net),
  { id: 'packagingName', label: 'Ambalaza', width: 140, value: (it) => it.packagingName },
  whole('received', 'Primljeno', 95, (it) => it.received),
  whole('issued', 'Izdato', 75, (it) => it.issued),
  date(80, (it) => it.date),
]

/** Right: the sheet's items, in the order they were added. */
export const SHEET_COLUMNS: GridColumn<PalletItem>[] = [
  { id: 'receiptNoteNumber', label: 'Broj otk.lista', width: 95, align: 'right', value: (it) => it.receiptNoteNumber },
  { id: 'supplierName', label: 'Dobavljač', value: (it) => it.supplierName },
  decimal('net', 'Neto', 85, (it) => it.net),
  whole('crates', 'Gajbi', 70, (it) => it.crates),
]

export const SHEET_TOTALS: GridTotals<PalletItem> = {
  label: 'Ukupno',
  values: (rows) => ({
    net: formatDecimal(round2(rows.reduce((sum, it) => sum + it.net, 0))),
    crates: String(rows.reduce((sum, it) => sum + it.crates, 0)),
  }),
}

/** Listanje paletnih listova, left: every sheet. */
export const PALLET_COLUMNS: GridColumn<Pallet>[] = [
  { id: 'number', label: 'Broj pal. lista', width: 90, align: 'right', value: (p) => p.number },
  date(80, (p) => p.date),
  { id: 'fruitName', label: 'Artikl', value: (p) => p.fruitName },
  decimal('palletWeight', 'Masa palete', 85, (p) => p.palletWeight),
  decimal('packagingMass', 'Masa ambalaze', 105, (p) => p.packagingMass),
  decimal('netMass', 'Masa robe', 75, (p) => p.netMass),
  decimal('gross', 'UKUPNO', 90, (p) => p.gross),
]

const MASSES = ['palletWeight', 'packagingMass', 'netMass', 'gross'] as const

export const PALLET_TOTALS: GridTotals<Pallet> = {
  label: 'ZBIR',
  values: (rows) =>
    Object.fromEntries(MASSES.map((id) => [id, formatDecimal(round2(rows.reduce((sum, p) => sum + p[id], 0)))])),
}

/** Listanje paletnih listova, right: the selected sheet's items. */
export const LIST_ITEM_COLUMNS: GridColumn<PalletItem>[] = [
  { id: 'supplierName', label: 'Dobavljač', value: (it) => it.supplierName },
  decimal('net', 'Količina', 85, (it) => it.net),
  whole('crates', 'Kol. ambalaze', 105, (it) => it.crates),
  { id: 'receiptNoteNumber', label: 'Otkupni list', width: 85, align: 'right', value: (it) => it.receiptNoteNumber },
]
