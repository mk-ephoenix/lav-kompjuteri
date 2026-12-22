import type { LedgerEntry } from '../../types/turnoverLedger'
import { useCompany } from '../../hooks/useCompany'
import { formatPrintDate, parseIsoDate, toIsoDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'
import { byBookOrder, sumEntries } from './ledger'

// The KEP book for a period (docs/screens/turnover-ledger, "KEP printout"):
// title, the responsible person and the purchase point left, the company
// right, then the entries with the carry-over row ("Promet do:") first and
// "UKUPNO ZA DOKUMENT:" last. "Strana: n" is printed in the page's bottom
// right corner by the `kep` page rule (TurnoverLedgerScreen.css).

export interface KepPrintJob {
  pointName: string
  /** "YYYY-MM-DD", from and to, both included. */
  from: string
  to: string
  /** All entries of the purchase point (the carry-over is taken from them too). */
  entries: LedgerEntry[]
}

/** "2026-01-01" → "31/12/2025": the day before, as the old printout writes it. */
function dayBefore(iso: string): string {
  const date = parseIsoDate(iso)
  if (!date) return ''
  date.setDate(date.getDate() - 1)
  return formatPrintDate(toIsoDate(date)).replaceAll('.', '/')
}

/** The title's year: "2026" for a period within one year, "2015-2026" across years. */
function periodYears(from: string, to: string): string {
  const first = from.slice(0, 4)
  const last = to.slice(0, 4)
  return first === last ? first : `${first}-${last}`
}

const round2 = (n: number) => Math.round(n * 100) / 100

/** An entry's amount; 0 stays empty, as in the old printout. */
const amount = (value: number) => (value === 0 ? '' : formatDecimal(value))

export function KepPrintout({ pointName, from, to, entries }: KepPrintJob) {
  const company = useCompany()
  const sorted = [...entries].sort(byBookOrder)
  const carry = sumEntries(sorted.filter((e) => e.date < from))
  const period = sorted.filter((e) => e.date >= from && e.date <= to)
  const periodSums = sumEntries(period)
  const total = {
    debit: round2(carry.debit + periodSums.debit),
    credit: round2(carry.credit + periodSums.credit),
  }

  return (
    <div className="kep-printout">
      <h2 className="kep-printout__title">KNJIGA EVIDENCIJE PROMETA ZA {periodYears(from, to)} GODINU</h2>

      <div className="kep-printout__head">
        <dl className="kep-printout__point">
          <div>
            <dt>Odgovorno lice:</dt>
            <dd className="kep-printout__sign" />
          </div>
          <div>
            <dt>Prodajni objekat:</dt>
            <dd>{pointName}</dd>
          </div>
        </dl>
        <div className="kep-printout__company">
          <p>{company.name}</p>
          <p>{company.address}</p>
          <p>{company.street}</p>
          <p>PIB: {company.taxId}</p>
        </div>
      </div>

      <table className="kep-printout__table">
        <colgroup>
          <col style={{ width: '7%' }} />
          <col style={{ width: '11%' }} />
          <col />
          <col style={{ width: '16%' }} />
          <col style={{ width: '16%' }} />
        </colgroup>
        <thead>
          <tr>
            <th>Redni broj</th>
            <th>Datum knjizenja</th>
            <th>Opis knjizenja</th>
            <th>Zaduzenje</th>
            <th>Razduzenje</th>
          </tr>
        </thead>
        <tbody>
          <tr className="kep-printout__sum">
            <th colSpan={3} scope="row">
              Promet do: <span className="kep-printout__carry-date">{dayBefore(from)}</span>
            </th>
            <td>{formatDecimal(carry.debit)}</td>
            <td>{formatDecimal(carry.credit)}</td>
          </tr>
          {period.map((e, i) => (
            <tr key={e.id}>
              <td className="kep-printout__num">{i + 1}</td>
              <td>{formatPrintDate(e.date)}</td>
              <td>{e.description}</td>
              <td className="kep-printout__num">{amount(e.debit)}</td>
              <td className="kep-printout__num">{amount(e.credit)}</td>
            </tr>
          ))}
          {/* In the body, not a <tfoot>: a footer group would repeat on every page. */}
          <tr className="kep-printout__sum">
            <th colSpan={3} scope="row">
              UKUPNO ZA DOKUMENT:
            </th>
            <td>{formatDecimal(total.debit)}</td>
            <td>{formatDecimal(total.credit)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

