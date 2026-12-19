import { CompanyReport, type ReportColumn } from '../../components/CompanyReport'
import { formatDecimal } from '../../utils/formatNumber'
import { paidRows, pivotFruits, pivotRows, type PaidRow, type PivotMeasure, type PivotRow } from './summaries'

// The summary reports' printouts (DESCRIPTION.md, "Summary reports"), in the
// company report layout of the old screenshots. UI preview: printed from the
// sample rows (sampleData.ts).

const sum = <T,>(rows: T[], value: (row: T) => number) => rows.reduce((s, r) => s + value(r), 0)
/** Empty when 0, as in the old printouts. */
const cell = (n: number) => (Math.round(n * 100) === 0 ? '' : formatDecimal(n))

const PIVOT_TITLES: Record<PivotMeasure, string> = {
  kg: 'Primljene količine po vrsti voća u kg.',
  value: 'Vrednost primljenih količina po vrsti voća u din.',
}

interface PivotPrintoutProps {
  measure: PivotMeasure
  /** A purchase point, or null for all suppliers from all purchase points. */
  purchasePointId: number | null
}

/**
 * `Primljene količine po vrsti voća u kg.` / `Vrednost primljenih količina po
 * vrsti voća u din.`: one row per supplier, every fruit column fitted on the
 * page width (landscape), a sums row and `*** Kraj izveštaja ***`.
 */
export function PivotPrintout({ measure, purchasePointId }: PivotPrintoutProps) {
  const rows = pivotRows(purchasePointId, measure)
  const fruits = pivotFruits(purchasePointId)
  const columns: ReportColumn<PivotRow>[] = [
    { id: 'name', label: 'Ime i prezime', value: (r) => r.name, width: 17 },
    ...fruits.map(
      (f): ReportColumn<PivotRow> => ({
        id: `fruit${f.id}`,
        label: f.name,
        value: (r) => cell(r.cells[f.id] ?? 0),
        numeric: true,
      }),
    ),
    {
      id: 'total',
      label: measure === 'kg' ? 'Ukupno (kg)' : 'Ukupno (din)',
      value: (r) => formatDecimal(r.total),
      numeric: true,
      width: 10,
    },
  ]
  const totals: Record<string, string> = { total: formatDecimal(sum(rows, (r) => r.total)) }
  for (const f of fruits) totals[`fruit${f.id}`] = formatDecimal(sum(rows, (r) => r.cells[f.id] ?? 0))
  return (
    <div className="reports__print-wide">
      <CompanyReport
        title={PIVOT_TITLES[measure]}
        columns={columns}
        rows={rows}
        getKey={(r) => r.code}
        totals={totals}
      />
    </div>
  )
}

type PaidAmount = Exclude<keyof PaidRow, 'code' | 'name'>
const PAID_AMOUNTS: readonly PaidAmount[] = ['transfer', 'goods', 'cash', 'priceDifference', 'total']

const money = (id: PaidAmount, label: string): ReportColumn<PaidRow> => ({
  id,
  label,
  value: (r) => cell(r[id]),
  numeric: true,
  width: 13,
})

const PAID_COLUMNS: ReportColumn<PaidRow>[] = [
  { id: 'name', label: 'Ime i prezime', value: (r) => r.name },
  money('transfer', 'Žiralno'),
  money('goods', 'Robno'),
  money('cash', 'Gotovina'),
  money('priceDifference', 'Razlika u ceni'),
  { ...money('total', 'Ukupno'), value: (r) => formatDecimal(r.total) },
]

/**
 * `Ukupno isplaćeno dinara`: one row per supplier with payouts, all time and
 * all purchase points; sums row, `Stavki:` with the row count, then the end row.
 */
export function PaidPrintout() {
  const rows = paidRows()
  const totals: Record<string, string> = {}
  for (const id of PAID_AMOUNTS) totals[id] = formatDecimal(sum(rows, (r) => r[id]))
  return (
    <CompanyReport
      title="Ukupno isplaćeno dinara"
      columns={PAID_COLUMNS}
      rows={rows}
      getKey={(r) => r.code}
      totals={totals}
      // Stavki comes between the table and the end row.
      endRow={false}
    >
      <p className="reports__print-count">
        <span>Stavki:</span> {rows.length}
      </p>
      <p className="company-report__end">*** Kraj izveštaja ***</p>
    </CompanyReport>
  )
}
