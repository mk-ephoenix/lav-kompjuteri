import { CompanyReport, type ReportColumn } from '../../components/CompanyReport'
import { PrintedList, type PrintColumn } from '../../components/ScreenChrome'
import type { Payment } from '../../types/payment'
import type { Supplier } from '../../types/supplier'
import { formatPrintDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'
import { paymentKindLabel, sumAmounts, sumByKind } from '../../utils/payments'
import { SUPPLIER_LOOKUP_COLUMNS, supplierKey } from './columns'

// The Isplate screen's printed reports (docs/screens/payouts, "Generated
// Documents & Printouts"): company report, table with the total of the
// amounts, then the sums per payout type.

const num = formatDecimal
const paymentKey = (p: Payment) => String(p.id)

/** The lines under every payout report. */
function KindSums({ rows }: { rows: Payment[] }) {
  const sums = sumByKind(rows)
  const lines: [string, number][] = [
    ['Ukupan dinarski deo:', sums.cash],
    ['Ukupan žiralni deo:', sums.transfer],
    ['Ukupan robni deo:', sums.goods],
    ['Razlika u ceni:', sums.price_difference],
  ]
  return (
    <dl className="payout-report__sums">
      {lines.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{num(value)}</dd>
        </div>
      ))}
    </dl>
  )
}

const totalOf = (rows: Payment[]) => ({ amount: num(sumAmounts(rows)) })

const SUPPLIER_REPORT_COLUMNS: ReportColumn<Payment>[] = [
  { id: 'date', label: 'Datum', width: 12, value: (p) => formatPrintDate(p.date) },
  { id: 'amount', label: 'Isplaćeni iznos', width: 15, numeric: true, value: (p) => num(p.amount) },
  { id: 'kind', label: 'Tip isplate', width: 13, value: (p) => paymentKindLabel(p.kind) },
  { id: 'bankAccount', label: 'Tekuci racun', width: 19, value: (p) => p.bankAccount },
  { id: 'receiptNumber', label: 'Broj priznanice', width: 13, value: (p) => p.receiptNumber },
  { id: 'note', label: 'Napomena', value: (p) => p.note },
]

/** Report 3, "Isplate za dobavljača:" (tabs Unos and Isplate dobavljaču). */
export function SupplierPayoutsReport({ supplier, rows }: { supplier: Supplier; rows: Payment[] }) {
  const place = [supplier.city, supplier.address].filter((s) => s !== '').join(', ')
  return (
    <CompanyReport
      title="Isplate za dobavljača:"
      titleAside={
        <div className="payout-report__supplier">
          <p>{supplier.code}</p>
          <p className="payout-report__supplier-name">{supplier.name}</p>
          <p>{place}</p>
          <p>Br.reš: {supplier.decisionNumber}</p>
        </div>
      }
      columns={SUPPLIER_REPORT_COLUMNS}
      rows={rows}
      getKey={paymentKey}
      totals={totalOf(rows)}
    >
      <KindSums rows={rows} />
    </CompanyReport>
  )
}

const YEAR_REPORT_COLUMNS: ReportColumn<Payment>[] = [
  { id: 'date', label: 'Datum', width: 10, value: (p) => formatPrintDate(p.date) },
  { id: 'receiptNumber', label: 'Broj', width: 7, value: (p) => p.receiptNumber },
  { id: 'supplierCode', label: 'Šifra', width: 7, numeric: true, value: (p) => p.supplierCode },
  { id: 'supplierName', label: 'Ime', width: 20, value: (p) => p.supplierName },
  { id: 'amount', label: 'Isplaćeni iznos', width: 13, numeric: true, value: (p) => num(p.amount) },
  { id: 'kind', label: 'Tip', width: 10, value: (p) => paymentKindLabel(p.kind) },
  { id: 'bankAccount', label: 'Tekuci racun', width: 15, value: (p) => p.bankAccount },
  { id: 'note', label: 'Napomena', value: (p) => p.note },
]

/** Report 1, "Isplate u godini:" (tab Spisak svih isplata). */
/** "Isplate u godini: <year>", or "Spisak svih isplata" when year is null (all payouts). */
export function YearPayoutsReport({ rows, year }: { rows: Payment[]; year: number | null }) {
  return (
    <CompanyReport
      title={year === null ? 'Spisak svih isplata' : 'Isplate u godini:'}
      subtitle={year === null ? undefined : String(year)}
      columns={YEAR_REPORT_COLUMNS}
      rows={rows}
      getKey={paymentKey}
      totals={totalOf(rows)}
    >
      <KindSums rows={rows} />
    </CompanyReport>
  )
}

const DAILY_REPORT_COLUMNS: ReportColumn<Payment>[] = [
  { id: 'supplierCode', label: 'Šifra', width: 7, numeric: true, value: (p) => p.supplierCode },
  { id: 'supplierName', label: 'Naziv', width: 24, value: (p) => p.supplierName },
  { id: 'amount', label: 'Iznos', width: 13, numeric: true, value: (p) => num(p.amount) },
  { id: 'kind', label: 'Tip', width: 10, value: (p) => paymentKindLabel(p.kind) },
  { id: 'receiptNumber', label: 'Br.prizn.', width: 9, value: (p) => p.receiptNumber },
  { id: 'bankAccount', label: 'Tekuci r.', width: 15, value: (p) => p.bankAccount },
  { id: 'note', label: 'Napomena', value: (p) => p.note },
]

/** Report 2, "Isplata za dan:" (tab Spisak dnevnih isplata). */
export function DailyPayoutsReport({ rows, date }: { rows: Payment[]; date: string }) {
  return (
    <CompanyReport
      title="Isplata za dan:"
      subtitle={formatPrintDate(date)}
      columns={DAILY_REPORT_COLUMNS}
      rows={rows}
      getKey={paymentKey}
      totals={totalOf(rows)}
    >
      <KindSums rows={rows} />
    </CompanyReport>
  )
}

const SUPPLIER_PRINT_COLUMNS: PrintColumn<Supplier>[] = SUPPLIER_LOOKUP_COLUMNS.map((c) => ({ label: c.label, value: c.value }))

/** The supplier lookup's "Print...". */
export function SupplierList({ rows }: { rows: Supplier[] }) {
  return <PrintedList title="Dobavljači" columns={SUPPLIER_PRINT_COLUMNS} rows={rows} getKey={supplierKey} />
}
