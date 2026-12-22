import type { ReactNode } from 'react'
import { useCompany } from '../hooks/useCompany'
import './CompanyReport.css'

// Template for the company's reports (the old app's "RPT_…" reports, e.g.
// docs/screens/receipt-note: "Finansijski izveštaj zaduženja za dan"):
// company block, a rule, a centered title with an underlined subtitle, a
// bordered table, an "Ukupno:" row, "*** Kraj izveštaja ***" and a signature line. Use it for every
// report with this look; plain lists use PrintedList (ScreenChrome).

/** The company's name and details, top left on reports and receipts. */
export function CompanyBlock({ withBankAccount = false }: { withBankAccount?: boolean }) {
  const company = useCompany()
  return (
    <div className="company-block">
      <p className="company-block__name">{company.name}</p>
      <p className="company-block__activity">{company.activity}</p>
      <p>
        PIB:{company.taxId}, rešenje:{company.decisionNumber}
      </p>
      {withBankAccount && <p>Tekući račun: {company.bankAccount}</p>}
      <p>
        {company.street}, {company.address}
      </p>
    </div>
  )
}

export interface ReportColumn<T> {
  id: string
  label: string
  value: (row: T) => string
  /** Right-aligned (numbers). */
  numeric?: boolean
  /** Width in % of the table; columns without one share the rest. */
  width?: number
  /** Extra class of its cells, e.g. bold or italic text. */
  className?: string
}

interface CompanyReportProps<T> {
  title: string
  /** Under the title, large and underlined (e.g. the report's date). */
  subtitle?: string
  /**
   * Shown right of the title, which then moves left (e.g. the supplier box of
   * "Isplate za dobavljača:").
   */
  titleAside?: ReactNode
  columns: ReportColumn<T>[]
  rows: T[]
  getKey: (row: T) => string
  /** Values of the "Ukupno:" row by column id; no row when left out. */
  totals?: Partial<Record<string, string>>
  /** Caption under the signature line, e.g. "dokument obradio". */
  signature?: string
  /**
   * The closing "*** Kraj izveštaja ***" every report has (COMMON.md, Printing).
   * Turn off only where the screen's description overrides it.
   */
  endRow?: boolean
  /** Anything printed after the table (before the signature). */
  children?: ReactNode
}

export function CompanyReport<T>({
  title,
  subtitle,
  titleAside,
  columns,
  rows,
  getKey,
  totals,
  signature,
  endRow = true,
  children,
}: CompanyReportProps<T>) {
  return (
    <div className="company-report">
      <header className="company-report__header">
        <CompanyBlock />
      </header>
      {titleAside ? (
        <div className="company-report__title-row">
          <h2 className="company-report__title">{title}</h2>
          {titleAside}
        </div>
      ) : (
        <h2 className="company-report__title">{title}</h2>
      )}
      {subtitle && <p className="company-report__subtitle">{subtitle}</p>}
      <table className="company-report__table">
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
                <td key={c.id} className={[c.numeric && 'company-report__num', c.className].filter(Boolean).join(' ') || undefined}>
                  {c.value(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {totals && (
          <tfoot>
            <tr className="company-report__totals">
              {columns.map((c, i) => {
                const value = totals[c.id]
                if (i === 0) return <th key={c.id}>Ukupno:</th>
                return (
                  <td key={c.id} className={value === undefined ? 'is-empty' : 'company-report__num'}>
                    {value}
                  </td>
                )
              })}
            </tr>
          </tfoot>
        )}
      </table>
      {endRow && <p className="company-report__end">*** Kraj izveštaja ***</p>}
      {children}
      {signature && (
        <div className="company-report__signature">
          <span>({signature})</span>
        </div>
      )}
    </div>
  )
}
