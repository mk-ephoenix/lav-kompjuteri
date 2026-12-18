import type { GridColumn, GridTotals } from '../../components/DataGrid'
import type { Payment } from '../../types/payment'
import type { Supplier } from '../../types/supplier'
import { formatGridDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'
import { paymentKindLabel, sumAmounts } from '../../utils/payments'

// Grid columns of the Isplate screen's tabs (docs/screens/payouts/DESCRIPTION.md).

const id: GridColumn<Payment> = { id: 'id', label: 'ID', width: 60, align: 'right', value: (p) => String(p.id), sortValue: (p) => p.id }
const date: GridColumn<Payment> = {
  id: 'date',
  label: 'Datum',
  width: 90,
  align: 'right',
  value: (p) => formatGridDate(p.date),
  sortValue: (p) => Date.parse(p.date),
}
const code: GridColumn<Payment> = {
  id: 'supplierCode',
  label: 'Šifra',
  width: 70,
  align: 'right',
  value: (p) => p.supplierCode,
  sortValue: (p) => Number(p.supplierCode),
}
const name: GridColumn<Payment> = { id: 'supplierName', label: 'Naziv', width: 200, value: (p) => p.supplierName }
const amount: GridColumn<Payment> = {
  id: 'amount',
  label: 'Iznos',
  width: 110,
  align: 'right',
  value: (p) => formatDecimal(p.amount),
  sortValue: (p) => p.amount,
}
const kind: GridColumn<Payment> = { id: 'kind', label: 'Tip', width: 110, value: (p) => paymentKindLabel(p.kind) }
const receipt = (label: string, width: number): GridColumn<Payment> => ({
  id: 'receiptNumber',
  label,
  width,
  value: (p) => p.receiptNumber,
})
const bankAccount: GridColumn<Payment> = { id: 'bankAccount', label: 'tekuci', width: 150, value: (p) => p.bankAccount }
// No width: Napomena takes the rest of the grid's width.
const note: GridColumn<Payment> = { id: 'note', label: 'Napomena', value: (p) => p.note }

/** "Unos": the payouts of the supplier in the form. */
export const ENTRY_COLUMNS = [id, code, name, amount, kind, receipt('Priznanica', 100), note]
/** "Spisak svih isplata". */
export const ALL_COLUMNS = [date, code, name, amount, kind, receipt('Priz.', 70), bankAccount, note]
/** "Spisak dnevnih isplata". */
export const DAILY_COLUMNS = [date, code, name, amount, kind, receipt('Priznanica', 100), bankAccount, note]
/** "Isplate dobavljaču". */
export const SUPPLIER_COLUMNS = [date, code, amount, kind, receipt('Priznanica', 100), bankAccount, note]

/** The UKUPNO row under every payout grid: the sum of Iznos of the rows shown. */
export const AMOUNT_TOTALS: GridTotals<Payment> = {
  label: 'UKUPNO',
  values: (rows) => ({ amount: formatDecimal(sumAmounts(rows)) }),
}

export const paymentKey = (p: Payment) => String(p.id)

/** The 🔍 list next to "Šifra dobavljača". */
export const SUPPLIER_LOOKUP_COLUMNS: GridColumn<Supplier>[] = [
  { id: 'code', label: 'Šifra', width: 70, value: (s) => s.code },
  { id: 'name', label: 'Ime i prezime', width: 220, value: (s) => s.name },
  { id: 'address', label: 'Adresa', width: 160, value: (s) => s.address },
  { id: 'city', label: 'Mesto', width: 120, value: (s) => s.city },
]

export const supplierKey = (s: Supplier) => s.code
