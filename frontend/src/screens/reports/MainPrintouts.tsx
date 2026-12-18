import { CompanyBlock, CompanyReport, type ReportColumn } from '../../components/CompanyReport'
import { formatPrintDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'
import {
  amounts,
  DELIVERIES,
  findSupplier,
  fruitName,
  PACKAGING,
  PAYOUTS,
  SUPPLIERS,
  VAT_RATE,
  type SampleDelivery,
  type SamplePayout,
} from './sampleData'
import { periodRows, priceRows, type PeriodQuery, type PeriodRow, type PriceRow, type SupplierKind } from './summaries'

// The printouts of the main reports, `Količine po otkupnim cenama` and
// `Otkupljene količine u periodu` (docs/screens/reports/DESCRIPTION.md), laid
// out as the old screenshots. UI preview: printed from the sample rows.

export interface Period {
  /** "YYYY-MM-DD" */
  from: string
  to: string
}

const num = formatDecimal
const round2 = (n: number) => Math.round(n * 100) / 100
const sum = <T,>(rows: readonly T[], value: (row: T) => number) => round2(rows.reduce((s, r) => s + value(r), 0))
const inPeriod = ({ from, to }: Period) => (date: string) => date >= from && date <= to
const periodLabel = ({ from, to }: Period) => `${formatPrintDate(from)} - ${formatPrintDate(to)}`
const isCompany = (code: string) => (findSupplier(code)?.taxId ?? '') !== ''
const byDateAndNumber = (a: SampleDelivery, b: SampleDelivery) =>
  a.date.localeCompare(b.date) || Number(a.noteNumber) - Number(b.noteNumber) || a.id - b.id

/** `*** Kraj izveštaja ***` where the template's own end row would come too early. */
const EndRow = () => <p className="company-report__end">*** Kraj izveštaja ***</p>

// ---- Robni izveštaj ----

interface PackagingRow {
  name: string
  issued: number
  received: number
}

/** One row per packaging used, numbered as in the packaging list: `1.Gajba 6/1`. */
function packagingRows(items: readonly SampleDelivery[]): PackagingRow[] {
  return PACKAGING.map((name, i) => {
    const of = items.filter((d) => d.packaging === name)
    return { name: `${i + 1}.${name}`, issued: sum(of, (d) => d.issued), received: sum(of, (d) => d.received), used: of.length > 0 }
  })
    .filter((r) => r.used)
    .map(({ name, issued, received }) => ({ name, issued, received }))
}

const PACKAGING_COLUMNS: ReportColumn<PackagingRow>[] = [
  { id: 'name', label: 'Ambalaža', width: 46, value: (r) => r.name },
  { id: 'issued', label: 'Izdato', width: 18, numeric: true, value: (r) => String(r.issued) },
  { id: 'received', label: 'Vraćeno', width: 18, numeric: true, value: (r) => String(r.received) },
  { id: 'balance', label: 'SALDO', numeric: true, value: (r) => String(r.received - r.issued) },
]

/** A small bordered table under a report's main table (packaging, a supplier's lists). */
function SideTable<T>({
  columns,
  rows,
  getKey,
  totals,
  className,
}: {
  columns: ReportColumn<T>[]
  rows: readonly T[]
  getKey: (row: T) => string
  totals?: Partial<Record<string, string>>
  className?: string
}) {
  return (
    <table className={`company-report__table${className ? ` ${className}` : ''}`}>
      <colgroup>
        {columns.map((c) => (
          <col key={c.id} style={c.width ? { width: `${c.width}%` } : undefined} />
        ))}
      </colgroup>
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.id}>{c.label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={getKey(row)}>
            {columns.map((c) => (
              <td key={c.id} className={c.numeric ? 'company-report__num' : undefined}>
                {c.value(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
      {totals && (
        <tfoot>
          <tr className="company-report__totals">
            {columns.map((c, i) =>
              i === 0 ? (
                <th key={c.id}>Ukupno:</th>
              ) : (
                <td key={c.id} className={totals[c.id] === undefined ? 'is-empty' : 'company-report__num'}>
                  {totals[c.id]}
                </td>
              ),
            )}
          </tr>
        </tfoot>
      )}
    </table>
  )
}

const GOODS_COLUMNS: ReportColumn<SampleDelivery>[] = [
  { id: 'number', label: 'Br. dok.', width: 8, numeric: true, value: (d) => d.noteNumber },
  { id: 'date', label: 'Datum', width: 10, value: (d) => formatPrintDate(d.date) },
  {
    id: 'name',
    label: 'Naziv',
    value: (d) => [fruitName(d.fruitId), findSupplier(d.supplierCode)?.name ?? '', findSupplier(d.supplierCode)?.city ?? ''].join(','),
  },
  { id: 'gross', label: 'Bruto:', width: 10, numeric: true, value: (d) => num(d.gross) },
  { id: 'net', label: 'Neto:', width: 10, numeric: true, value: (d) => num(d.net) },
  { id: 'packaging', label: 'Tip gajbe', width: 14, value: (d) => d.packaging },
  { id: 'issued', label: 'Gajbi -', width: 7, numeric: true, value: (d) => String(d.issued) },
  { id: 'received', label: 'Gajbi +', width: 7, numeric: true, value: (d) => String(d.received) },
]

export interface GoodsQuery extends Period {
  kind: SupplierKind
  purchasePointId: number
}

/**
 * `Otkup za period:` – the receipt note items of the period at the purchase
 * point, from suppliers of the chosen kind, by date; sums; the packaging
 * table; `M.P.` and the signature.
 */
export function GoodsPrintout({ from, to, kind, purchasePointId }: GoodsQuery) {
  const items = DELIVERIES.filter(
    (d) => d.purchasePointId === purchasePointId && inPeriod({ from, to })(d.date) && isCompany(d.supplierCode) === (kind === 'companies'),
  ).sort(byDateAndNumber)
  return (
    <CompanyReport
      title="Otkup za period:"
      subtitle={periodLabel({ from, to })}
      columns={GOODS_COLUMNS}
      rows={items}
      getKey={(d) => String(d.id)}
      totals={{
        gross: num(sum(items, (d) => d.gross)),
        net: num(sum(items, (d) => d.net)),
        issued: String(sum(items, (d) => d.issued)),
        received: String(sum(items, (d) => d.received)),
      }}
      signature="dokument obradio"
      // The packaging table comes before the end row.
      endRow={false}
    >
      <SideTable
        columns={PACKAGING_COLUMNS}
        rows={packagingRows(items)}
        getKey={(r) => r.name}
        className="reports__print-packaging"
      />
      <EndRow />
      <p className="reports__print-stamp">M.P.</p>
    </CompanyReport>
  )
}

// ---- Finansijski izveštaj ----

interface NoteRow {
  number: string
  date: string
  base: number
  vat: number
  total: number
}

/** One row per receipt note (any purchase point), summing its items. */
function noteRows(items: readonly SampleDelivery[]): NoteRow[] {
  const byNumber = new Map<string, NoteRow>()
  for (const d of [...items].sort(byDateAndNumber)) {
    const row = byNumber.get(d.noteNumber) ?? { number: d.noteNumber, date: d.date, base: 0, vat: 0, total: 0 }
    const a = amounts(d)
    row.base = round2(row.base + a.base)
    row.vat = round2(row.vat + a.vat)
    row.total = round2(row.total + a.total)
    byNumber.set(d.noteNumber, row)
  }
  return [...byNumber.values()]
}

const NOTE_COLUMNS: ReportColumn<NoteRow>[] = [
  { id: 'number', label: 'Broj', width: 10, numeric: true, value: (r) => r.number },
  { id: 'date', label: 'Datum', width: 14, value: (r) => formatPrintDate(r.date) },
  { id: 'base', label: 'Osnovica', width: 22, numeric: true, value: (r) => num(r.base) },
  { id: 'rate', label: 'Stopa', width: 9, value: () => `${VAT_RATE} %` },
  { id: 'vat', label: 'Pdv', width: 20, numeric: true, value: (r) => num(r.vat) },
  { id: 'total', label: 'Ukupno', numeric: true, value: (r) => num(r.total) },
]

/** `Finansijski izveštaj zaduženja za period:` – every receipt note of the period, by date and number. */
export function FinancialPrintout(period: Period) {
  const rows = noteRows(DELIVERIES.filter((d) => inPeriod(period)(d.date)))
  return (
    <CompanyReport
      title="Finansijski izveštaj zaduženja za period:"
      subtitle={periodLabel(period)}
      columns={NOTE_COLUMNS}
      rows={rows}
      getKey={(r) => r.number}
      totals={{ base: num(sum(rows, (r) => r.base)), vat: num(sum(rows, (r) => r.vat)), total: num(sum(rows, (r) => r.total)) }}
      signature="dokument obradio"
    />
  )
}

// ---- Kartica dobavljača ----

const LEDGER_ITEM_COLUMNS: ReportColumn<SampleDelivery>[] = [
  { id: 'number', label: 'Br. dok.', width: 8, numeric: true, value: (d) => d.noteNumber },
  { id: 'date', label: 'Datum', width: 10, value: (d) => formatPrintDate(d.date) },
  { id: 'fruit', label: 'Artikl', value: (d) => fruitName(d.fruitId) },
  { id: 'gross', label: 'Bruto', width: 9, numeric: true, value: (d) => num(d.gross) },
  { id: 'net', label: 'Neto', width: 9, numeric: true, value: (d) => num(d.net) },
  { id: 'price', label: 'Cena', width: 8, numeric: true, value: (d) => num(d.price) },
  { id: 'base', label: 'Osnovica', width: 11, numeric: true, value: (d) => num(amounts(d).base) },
  { id: 'vat', label: 'Pdv', width: 9, numeric: true, value: (d) => num(amounts(d).vat) },
  { id: 'total', label: 'Ukupno', width: 11, numeric: true, value: (d) => num(amounts(d).total) },
]

const KIND_LABELS: Record<SamplePayout['kind'], string> = {
  transfer: 'Žiralno',
  goods: 'Robno',
  cash: 'Gotovina',
  price_difference: 'Razlika u ceni',
}

const LEDGER_PAYOUT_COLUMNS: ReportColumn<SamplePayout>[] = [
  { id: 'date', label: 'Datum', width: 12, value: (p) => formatPrintDate(p.date) },
  { id: 'amount', label: 'Isplaćeni iznos', width: 15, numeric: true, value: (p) => num(p.amount) },
  { id: 'kind', label: 'Tip isplate', width: 13, value: (p) => KIND_LABELS[p.kind] },
  { id: 'bankAccount', label: 'Tekuci racun', width: 19, value: (p) => p.bankAccount },
  { id: 'receiptNumber', label: 'Broj priznanice', width: 13, value: (p) => p.receiptNumber },
  { id: 'note', label: 'Napomena', value: (p) => p.note },
]

/** Label + bold amount lines under a list (payout types, the closing balance). */
function SumLines({ lines }: { lines: [string, string][] }) {
  return (
    <dl className="reports__print-sums">
      {lines.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export interface LedgerQuery extends Period {
  supplierCode: string
}

/**
 * `Kartica dobavljača`: the supplier box, then `Lista predatih artikala`,
 * `Lista ambalaže` and `Lista isplata` for the period (an empty list keeps its
 * heading), the closing balance and `*** Kraj izveštaja ***`.
 */
export function SupplierLedgerPrintout({ supplierCode, from, to }: LedgerQuery) {
  const supplier = findSupplier(supplierCode)
  const within = inPeriod({ from, to })
  const items = DELIVERIES.filter((d) => d.supplierCode === supplier?.code && within(d.date)).sort(byDateAndNumber)
  const payouts = PAYOUTS.filter((p) => p.supplierCode === supplier?.code && within(p.date)).sort((a, b) =>
    a.date.localeCompare(b.date),
  )
  const byKind = (kind: SamplePayout['kind']) => sum(payouts, (p) => (p.kind === kind ? p.amount : 0))
  const goodsValue = sum(items, (d) => amounts(d).total)
  const paid = sum(payouts, (p) => p.amount)
  const balance = round2(goodsValue - paid)
  return (
    <div className="company-report">
      <header className="company-report__header">
        <CompanyBlock />
      </header>
      <div className="company-report__title-row">
        <h2 className="company-report__title">Kartica dobavljača</h2>
        <div className="reports__print-supplier">
          <p>{supplier?.code ?? supplierCode}</p>
          <p className="reports__print-supplier-name">{supplier?.name ?? ''}</p>
          <p>{supplier ? `${supplier.city},` : ''}</p>
          <p>Br.reš:</p>
        </div>
      </div>

      <h3 className="reports__print-section">Lista predatih artikala</h3>
      {items.length > 0 && (
        <SideTable
          columns={LEDGER_ITEM_COLUMNS}
          rows={items}
          getKey={(d) => String(d.id)}
          totals={{
            gross: num(sum(items, (d) => d.gross)),
            net: num(sum(items, (d) => d.net)),
            base: num(sum(items, (d) => amounts(d).base)),
            vat: num(sum(items, (d) => amounts(d).vat)),
            total: num(goodsValue),
          }}
        />
      )}

      <h3 className="reports__print-section">Lista ambalaže</h3>
      {items.length > 0 && (
        <SideTable columns={PACKAGING_COLUMNS} rows={packagingRows(items)} getKey={(r) => r.name} className="reports__print-packaging" />
      )}

      <h3 className="reports__print-section">Lista isplata</h3>
      {payouts.length > 0 && (
        <>
          <SideTable
            columns={LEDGER_PAYOUT_COLUMNS}
            rows={payouts}
            getKey={(p) => p.receiptNumber}
            totals={{ amount: num(paid) }}
          />
          <SumLines
            lines={[
              ['Ukupan dinarski deo:', num(byKind('cash'))],
              ['Ukupan žiralni deo:', num(byKind('transfer'))],
              ['Ukupan robni deo:', num(byKind('goods'))],
              ['Razlika u ceni:', num(byKind('price_difference'))],
            ]}
          />
        </>
      )}

      <SumLines
        lines={[
          ['Ukupna vrednost predate robe:', num(goodsValue)],
          ['Ukupno finansijsko/robno razduženje:', num(paid)],
          ['Trenutno stanje prema dobavljaču:', `${balance > 0 ? '+' : ''}${num(balance)}`],
        ]}
      />
      <EndRow />
    </div>
  )
}

// ---- Stanje dobavljača ----

interface BalanceRow {
  code: string
  name: string
  goodsValue: number
  paid: number
  balance: number
}

/** Every supplier, by name: goods value with VAT, everything paid (all four types), the balance. */
function balanceRows(): BalanceRow[] {
  return SUPPLIERS.map((s) => {
    const goodsValue = sum(
      DELIVERIES.filter((d) => d.supplierCode === s.code),
      (d) => amounts(d).total,
    )
    const paid = sum(
      PAYOUTS.filter((p) => p.supplierCode === s.code),
      (p) => p.amount,
    )
    return { code: s.code, name: s.name, goodsValue, paid, balance: round2(goodsValue - paid) }
  }).sort((a, b) => a.name.localeCompare(b.name, 'sr-Latn'))
}

const BALANCE_COLUMNS: ReportColumn<BalanceRow>[] = [
  { id: 'code', label: 'Sifra dobavlj', width: 8, numeric: true, value: (r) => r.code },
  { id: 'name', label: 'Ime i prezime', value: (r) => r.name },
  { id: 'goodsValue', label: 'Vrednost primljene robe', width: 18, numeric: true, value: (r) => num(r.goodsValue) },
  { id: 'paid', label: 'Uplaćeni iznos', width: 18, numeric: true, value: (r) => num(r.paid) },
  { id: 'balance', label: 'Stanje', width: 18, numeric: true, value: (r) => num(r.balance) },
]

/** `Pregled stanja sa dobavljačima`: every supplier, the totals and `*** Kraj izveštaja ***`. */
export function BalancePrintout() {
  const rows = balanceRows()
  return (
    <CompanyReport
      title="Pregled stanja sa dobavljačima"
      columns={BALANCE_COLUMNS}
      rows={rows}
      getKey={(r) => r.code}
      totals={{
        goodsValue: num(sum(rows, (r) => r.goodsValue)),
        paid: num(sum(rows, (r) => r.paid)),
        balance: num(sum(rows, (r) => r.balance)),
      }}
    />
  )
}

// ---- Količine po otkupnim cenama ----

/** The supplier's code and name only on its first row, as in the old printout. */
type PricePrintRow = PriceRow & { first: boolean }

const PRICE_PRINT_COLUMNS: ReportColumn<PricePrintRow>[] = [
  { id: 'code', label: 'Sifra', width: 9, className: 'reports__print-center', value: (r) => (r.first ? r.supplierCode : '') },
  { id: 'supplier', label: 'Dobavljac', width: 28, className: 'reports__print-bold', value: (r) => (r.first ? r.supplierName : '') },
  { id: 'fruit', label: 'Artikl', className: 'reports__print-italic', value: (r) => r.fruitName },
  { id: 'price', label: 'Cena', width: 14, numeric: true, value: (r) => num(r.price) },
  { id: 'quantity', label: 'Kol', width: 14, numeric: true, value: (r) => num(r.quantity) },
]

/** `Otkupljene količine po cenama`: every supplier (collapsed or not), all time; `*** Kraj izveštaja ***`. */
export function PricesPrintout() {
  const rows = priceRows().map((r, i, all) => ({ ...r, first: i === 0 || all[i - 1].supplierCode !== r.supplierCode }))
  return <CompanyReport title="Otkupljene količine po cenama" columns={PRICE_PRINT_COLUMNS} rows={rows} getKey={(r) => r.key} />
}

// ---- Otkupljene količine u periodu ----

const PERIOD_PRINT_COLUMNS: ReportColumn<PeriodRow>[] = [
  { id: 'name', label: 'Naziv', value: (r) => r.name },
  { id: 'gross', label: 'Bruto količina', width: 14, numeric: true, value: (r) => num(r.gross) },
  { id: 'net', label: 'Neto količina', width: 14, numeric: true, value: (r) => num(r.net) },
  { id: 'base', label: 'Osnovica', width: 14, numeric: true, value: (r) => num(r.base) },
  { id: 'vat', label: 'PDV', width: 14, numeric: true, value: (r) => num(r.vat) },
  { id: 'total', label: 'Ukupno', width: 14, numeric: true, value: (r) => num(r.total) },
]

/**
 * `Otkupljene količine u periodu od <od> do <do>`, the print date on the
 * right, the table with a sums row; no company block, as in the old printout.
 */
export function PeriodPrintout({ printedOn, ...query }: PeriodQuery & { printedOn: Date }) {
  const rows = periodRows(query)
  return (
    <div className="company-report reports__print-period">
      <div className="reports__print-period-title">
        <h2>
          Otkupljene količine u periodu od {formatPrintDate(query.from)} do {formatPrintDate(query.to)}
        </h2>
        <span>{`${String(printedOn.getDate()).padStart(2, '0')}/${String(printedOn.getMonth() + 1).padStart(2, '0')}/${printedOn.getFullYear()}`}</span>
      </div>
      <SideTable
        columns={PERIOD_PRINT_COLUMNS}
        rows={rows}
        getKey={(r) => String(r.fruitId)}
        totals={{
          gross: num(sum(rows, (r) => r.gross)),
          net: num(sum(rows, (r) => r.net)),
          base: num(sum(rows, (r) => r.base)),
          vat: num(sum(rows, (r) => r.vat)),
          total: num(sum(rows, (r) => r.total)),
        }}
      />
      <EndRow />
    </div>
  )
}
