import type { GridColumn } from '../../components/DataGrid'
import { formatGridDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'
import type { DispatchItem, DispatchNote, SampleArticle } from './sampleData'

// Grid columns of the Otpremnica (Lista utovara) screen
// (docs/screens/dispatch-note/DESCRIPTION.md); widths as in the old app.

export const noteKey = (n: DispatchNote) => String(n.number)
export const itemKey = (it: DispatchItem) => String(it.id)
export const articleKey = (a: SampleArticle) => String(a.id)

function decimal<T>(id: string, label: string, width: number, get: (row: T) => number): GridColumn<T> {
  return { id, label, width, align: 'right', value: (row) => formatDecimal(get(row)), sortValue: get }
}

function text<T>(id: string, label: string, width: number, get: (row: T) => string): GridColumn<T> {
  return { id, label, width, value: get }
}

/** `Rb.` / `Red. Broj`: the item's place on the note (1, 2, …). */
function position(label: string, width: number, items: () => DispatchItem[]): GridColumn<DispatchItem> {
  const at = (it: DispatchItem) => items().indexOf(it) + 1
  return { id: 'position', label, width, align: 'right', value: (it) => String(at(it)), sortValue: at }
}

const boxes = (width: number): GridColumn<DispatchItem> => ({
  id: 'boxes',
  label: 'Broj kutija',
  width,
  align: 'right',
  value: (it) => String(it.boxes),
  sortValue: (it) => it.boxes,
})

/** Unos otpremnice: the items of the note in the form. */
export function entryItemColumns(items: () => DispatchItem[]): GridColumn<DispatchItem>[] {
  return [
    position('Rb.', 55, items),
    { id: 'articleId', label: 'Šifra', width: 80, align: 'right', value: (it) => String(it.articleId), sortValue: (it) => it.articleId },
    { id: 'articleName', label: 'Naziv artikla', value: (it) => it.articleName },
    decimal('gross', 'Bruto', 100, (it) => it.gross),
    decimal('net', 'Neto', 100, (it) => it.net),
    boxes(90),
  ]
}

/** Pregled otpremnice, right: the selected note's items. */
export function reviewItemColumns(items: () => DispatchItem[]): GridColumn<DispatchItem>[] {
  return [
    position('Red. Broj', 70, items),
    { id: 'articleName', label: 'Naziv artikla', value: (it) => it.articleName },
    decimal('gross', 'Bruto', 85, (it) => it.gross),
    decimal('net', 'Neto', 92, (it) => it.net),
    boxes(80),
  ]
}

/** Pregled otpremnice, left: every note; it scrolls sideways. */
export const NOTE_COLUMNS: GridColumn<DispatchNote>[] = [
  { id: 'number', label: 'Broj', width: 75, align: 'right', value: (n) => String(n.number), sortValue: (n) => n.number },
  {
    id: 'date',
    label: 'Datum',
    width: 120,
    align: 'right',
    value: (n) => formatGridDate(n.date),
    sortValue: (n) => Date.parse(n.date),
  },
  text('customerName', 'Kupac', 290, (n) => n.customerName),
  text('customerAddress', 'Adresa i mesto kupca', 200, (n) => n.customerAddress),
  text('taxId', 'PIB', 90, (n) => n.taxId),
  text('driverName', 'Vozac', 115, (n) => n.driverName),
  text('driverIdCard', 'Broj l.k.', 125, (n) => n.driverIdCard),
  text('vehicle', 'Vozilo', 125, (n) => n.vehicle),
  text('trailer', 'Prikolica', 125, (n) => n.trailer),
  decimal('loadingTemperature', 'Utovarna temperatura', 125, (n) => n.loadingTemperature),
  text('loadingPlace', 'Mesto utovara', 125, (n) => n.loadingPlace),
  text('unloadingPlace', 'Mesto istovara', 125, (n) => n.unloadingPlace),
  text('note', 'Napomena', 200, (n) => n.note),
]

export const ARTICLE_COLUMNS: GridColumn<SampleArticle>[] = [
  { id: 'id', label: 'Šifra', width: 70, align: 'right', value: (a) => String(a.id), sortValue: (a) => a.id },
  { id: 'name', label: 'Naziv artikla', width: 260, value: (a) => a.name },
]
