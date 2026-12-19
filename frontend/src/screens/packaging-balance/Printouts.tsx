import { CompanyBlock } from '../../components/CompanyReport'
import { SignatureLine } from '../../components/DocumentHeader'
import { formatPrintDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'
import type { BalanceSupplier, PackagingMovement, PackagingSummaryRow } from './sampleData'

// The Ambalaža - pregled printouts (docs/screens/packaging-balance,
// "Generated Documents & Printouts"), as the old ones: the supplier's
// packaging card, the two receipts (revers) for an opening balance and for
// returned packaging, and the summary of issued and received packaging.

/** The rounded box with the supplier, top right. */
function SupplierBox({ supplier, withDecision }: { supplier: BalanceSupplier; withDecision?: boolean }) {
  return (
    <div className="packaging-print__supplier">
      <p>{supplier.code}</p>
      <p className="packaging-print__supplier-name">{supplier.name}</p>
      <p>
        {supplier.city}
        {withDecision && `, ${supplier.address}`}
      </p>
      {withDecision && <p>Br.reš:{supplier.decisionNumber}</p>}
    </div>
  )
}

interface CardProps {
  supplier: BalanceSupplier
  movements: readonly PackagingMovement[]
}

/** `Kartica ambalaže`: per packaging its lines, sums and `Stanje` (received − issued). */
export function PackagingCardPrintout({ supplier, movements }: CardProps) {
  const groups = new Map<string, PackagingMovement[]>()
  for (const m of movements) groups.set(m.packagingName, [...(groups.get(m.packagingName) ?? []), m])
  const sums = [...groups].map(([name, lines]) => {
    const sum = (v: (m: PackagingMovement) => number) => lines.reduce((s, m) => s + v(m), 0)
    const newReceived = sum((m) => m.newReceived)
    const newIssued = sum((m) => m.newIssued)
    const oldReceived = sum((m) => m.oldReceived)
    const oldIssued = sum((m) => m.oldIssued)
    return { name, lines, newReceived, newIssued, oldReceived, oldIssued, balance: newReceived + oldReceived - newIssued - oldIssued }
  })
  return (
    <article className="packaging-print">
      <header className="packaging-print__top">
        <div>
          <CompanyBlock />
          <h2 className="packaging-print__card-title">Kartica ambalaže</h2>
        </div>
        <SupplierBox supplier={supplier} withDecision />
      </header>
      {sums.map((g) => (
        <table key={g.name} className="document-table packaging-print__card">
          <colgroup>
            <col style={{ width: '11%' }} />
            <col style={{ width: '10%' }} />
            <col />
            <col style={{ width: '11.5%' }} />
            <col style={{ width: '11.5%' }} />
            <col style={{ width: '11%' }} />
            <col style={{ width: '11%' }} />
          </colgroup>
          <thead>
            <tr>
              <th>Broj dokumenta</th>
              <th>Datum</th>
              <th>Naziv:</th>
              <th>Primljeno novih</th>
              <th>Izdato novih</th>
              <th>Primljeno starih</th>
              <th>Izdato starih</th>
            </tr>
          </thead>
          <tbody>
            {g.lines.map((m) => (
              <tr key={m.id}>
                <td className="is-num">{m.document}</td>
                <td>{formatPrintDate(m.date)}</td>
                <td>{m.packagingName}</td>
                <td className="is-num">{m.newReceived}</td>
                <td className="is-num">{m.newIssued}</td>
                <td className="is-num">{m.oldReceived}</td>
                <td className="is-num">{m.oldIssued}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={3} className="packaging-print__balance">
                Stanje <span>{g.balance}</span>
              </th>
              <td className="is-num">{g.newReceived}</td>
              <td className="is-num">{g.newIssued}</td>
              <td className="is-num">{g.oldReceived}</td>
              <td className="is-num">{g.oldIssued}</td>
            </tr>
          </tfoot>
        </table>
      ))}
      <p className="packaging-print__total">
        Ukupno stanje ambalaže <span>{sums.reduce((s, g) => s + g.balance, 0)}</span>
      </p>
    </article>
  )
}

export interface ReversLine {
  packagingName: string
  quantity: number
}

interface ReversProps {
  supplier: BalanceSupplier
  /** `opening`: REVERS ZA POČETNO STANJE AMBALAŽE (Izdato); `returned`: REVERS ZA VRAĆENU AMBALAŽU (Vraćeno). */
  kind: 'opening' | 'returned'
  lines: readonly ReversLine[]
  /** YYYY-MM-DD, the print date. */
  date: string
}

/** Lines of the revers table: at least three, the empty ones to write in. */
const MIN_LINES = 3

function ReversCopy({ supplier, kind, lines, date }: ReversProps) {
  const blanks = Math.max(0, MIN_LINES - lines.length)
  return (
    <section className="packaging-print__revers">
      <header className="packaging-print__top">
        <CompanyBlock withBankAccount />
        <SupplierBox supplier={supplier} />
      </header>
      <p className="packaging-print__date">Datum:{formatPrintDate(date)}</p>
      <h2 className="packaging-print__revers-title">
        {kind === 'opening' ? 'REVERS ZA POČETNO STANJE AMBALAŽE' : 'REVERS ZA VRAĆENU AMBALAŽU'}
      </h2>
      <table className="packaging-print__revers-table">
        <thead>
          <tr>
            <th>Ambalaža</th>
            <th>{kind === 'opening' ? 'Izdato' : 'Vraćeno'}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.packagingName}>
              <td>{l.packagingName}</td>
              <td className="is-num">{l.quantity}</td>
            </tr>
          ))}
          {Array.from({ length: blanks }, (_, i) => (
            <tr key={`blank-${i}`}>
              <td />
              <td />
            </tr>
          ))}
        </tbody>
      </table>
      <div className="packaging-print__signatures">
        <SignatureLine caption="(ambalažu izdao)" />
        <span>M.P.</span>
        <SignatureLine caption="(ambalažu preuzeo)" />
      </div>
    </section>
  )
}

/** A revers printed twice on the page, for cutting along the dashed line. */
export function ReversPrintout(props: ReversProps) {
  return (
    <article className="packaging-print packaging-print--revers">
      <ReversCopy {...props} />
      <hr className="packaging-print__cut" />
      <ReversCopy {...props} />
    </article>
  )
}

interface SummaryProps {
  rows: readonly PackagingSummaryRow[]
  /** YYYY-MM-DD */
  from: string
  to: string
}

/** `Pregled izdate i primljene ambalaže`: one row per supplier and packaging; Razlika = izdato − primljeno. */
export function PackagingSummaryPrintout({ rows, from, to }: SummaryProps) {
  const issued = rows.reduce((s, r) => s + r.issued, 0)
  const received = rows.reduce((s, r) => s + r.received, 0)
  return (
    <article className="packaging-print packaging-print--summary">
      <h2 className="packaging-print__summary-title">Pregled izdate i primljene ambalaže</h2>
      <p className="packaging-print__period">
        U periodu od {formatPrintDate(from)} do {formatPrintDate(to)}
      </p>
      <table className="document-table packaging-print__summary">
        <colgroup>
          <col style={{ width: '6%' }} />
          <col style={{ width: '7%' }} />
          <col style={{ width: '27%' }} />
          <col style={{ width: '23%' }} />
          <col style={{ width: '12%' }} />
          <col style={{ width: '12%' }} />
          <col />
        </colgroup>
        <thead>
          <tr>
            <th>RBR</th>
            <th>Šifra dobavljača</th>
            <th>Ime</th>
            <th>Naziv ambalaže</th>
            <th>Ukupno izdato</th>
            <th>Ukupno primljeno</th>
            <th>Razlika</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.rowNumber}>
              <td className="is-num">{r.rowNumber}</td>
              <td className="is-num">{r.supplierCode}</td>
              <td>{r.supplierName}</td>
              <td>{r.packagingName}</td>
              <td className="is-num">{formatDecimal(r.issued)}</td>
              <td className="is-num">{formatDecimal(r.received)}</td>
              <td className="is-num">{formatDecimal(r.issued - r.received)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={4} className="packaging-print__no-border" />
            <td className="is-num">{formatDecimal(issued)}</td>
            <td className="is-num">{formatDecimal(received)}</td>
            <td className="is-num">{formatDecimal(issued - received)}</td>
          </tr>
        </tfoot>
      </table>
      <p className="company-report__end">*** Kraj izveštaja ***</p>
    </article>
  )
}
