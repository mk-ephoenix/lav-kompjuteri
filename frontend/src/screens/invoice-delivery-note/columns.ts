import type { GridColumn } from '../../components/DataGrid'
import { formatPrintDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'
import { invoiceValue, itemSalePrice, itemVat, type Invoice, type InvoiceItem } from './sampleData'

// Grid columns of the Računi-Otpremnice screen
// (docs/screens/invoice-delivery-note/DESCRIPTION.md). Dates are dd.mm.gggg,
// money 1,200.00.

export const invoiceKey = (inv: Invoice) => String(inv.id)
export const itemKey = (it: InvoiceItem) => String(it.id)

const dateSort = (iso: string) => (iso === '' ? 0 : Date.parse(iso))

const money = <T,>(id: string, label: string, width: number, get: (row: T) => number): GridColumn<T> => ({
  id,
  label,
  width,
  align: 'right',
  value: (row) => formatDecimal(get(row)),
  sortValue: get,
})

const date = (id: 'date' | 'turnoverDate' | 'dueDate', label: string, width: number): GridColumn<Invoice> => ({
  id,
  label,
  width,
  align: 'right',
  value: (inv) => formatPrintDate(inv[id]),
  sortValue: (inv) => dateSort(inv[id]),
})

const text = (id: keyof Invoice & string, label: string, width: number, get: (inv: Invoice) => string): GridColumn<Invoice> => ({
  id,
  label,
  width,
  value: get,
})

/** The discount on an invoice, as an amount (TODO: confirm what the old "Rabat" column shows). */
const discountAmount = (inv: Invoice) =>
  Math.round(inv.items.reduce((sum, it) => sum + (it.quantity * it.price * it.discount) / 100, 0) * 100) / 100

/** "Pregled računa", left: every invoice, newest first. No column fills; the grid scrolls sideways. */
export const INVOICE_COLUMNS: GridColumn<Invoice>[] = [
  { id: 'number', label: 'Broj', width: 75, align: 'right', value: (inv) => String(inv.number), sortValue: (inv) => inv.number },
  date('date', 'Datum', 95),
  text('customerName', 'Kupac', 220, (inv) => inv.customerName),
  date('turnoverDate', 'DPO', 95),
  date('dueDate', 'Valuta', 95),
  money<Invoice>('discount', 'Rabat', 95, discountAmount),
  text('unloadingPlace', 'MestoPrometa', 130, (inv) => inv.unloadingPlace),
  text('loadingPlace', 'Mesto_izdavanja', 140, (inv) => inv.loadingPlace),
  text('driver', 'Vozac', 110, (inv) => inv.driver),
  text('vehicle', 'Vozilo', 100, (inv) => inv.vehicle),
  text('accompanyingDocs', 'Prateci_dok', 150, (inv) => inv.accompanyingDocs),
  text('note', 'Napomena', 150, (inv) => inv.note),
  money<Invoice>('value', 'Vrednost', 110, invoiceValue),
  { id: 'id', label: 'RacunID', width: 85, align: 'right', value: (inv) => String(inv.id), sortValue: (inv) => inv.id },
]

const lineNo = (label: string, width: number): GridColumn<InvoiceItem> => ({
  id: 'lineNo',
  label,
  width,
  align: 'right',
  value: (it) => String(it.lineNo),
  sortValue: (it) => it.lineNo,
})
const quantity: GridColumn<InvoiceItem> = {
  id: 'quantity',
  label: 'Količina',
  width: 85,
  align: 'right',
  value: (it) => formatDecimal(it.quantity),
  sortValue: (it) => it.quantity,
}

/** "Unos računa": the items of the invoice in the form. Naziv artikla fills. */
export const ENTRY_ITEM_COLUMNS: GridColumn<InvoiceItem>[] = [
  lineNo('Rb.', 55),
  { id: 'articleName', label: 'Naziv artikla', value: (it) => it.articleName },
  quantity,
  money<InvoiceItem>('farmerTaxRate', 'Polj.por. %', 85, (it) => it.farmerTaxRate),
  money<InvoiceItem>('price', 'Cena', 85, (it) => it.price),
  money<InvoiceItem>('vatRate', 'Porez%', 80, (it) => it.vatRate),
  money<InvoiceItem>('vat', 'PDV', 95, itemVat),
]

/** "Pregled računa", right: the items of the selected invoice. Naziv artikla fills. */
export const LIST_ITEM_COLUMNS: GridColumn<InvoiceItem>[] = [
  lineNo('Red. Broj', 70),
  { id: 'articleName', label: 'Naziv artikla', value: (it) => it.articleName },
  quantity,
  money<InvoiceItem>('salePrice', 'Prodajna cena', 90, itemSalePrice),
]
