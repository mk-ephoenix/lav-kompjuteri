import type { ReactNode } from 'react'
import { DocumentCompanyBlock, DocumentTop } from '../../components/DocumentHeader'
import { formatPrintDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'
import type { OrderDraft } from './drafts'
import type { LaborLine, OutputLine, PackagingLine } from './sampleData'

// The printed work order (docs/screens/work-order, "Generated Documents &
// Printouts"), as the old printout: company block, the dates top right, the
// number, type and description, and one boxed table per item tab (Ambalaža,
// Rad, Učinci).

interface WorkOrderPrintoutProps {
  order: OrderDraft
  packaging: readonly PackagingLine[]
  labor: readonly LaborLine[]
  outputs: readonly OutputLine[]
}

/** A box with a heading and a table. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="work-order-print__section">
      <h3>{title}</h3>
      {children}
    </section>
  )
}

export function WorkOrderPrintout({ order, packaging, labor, outputs }: WorkOrderPrintoutProps) {
  return (
    <article className="document work-order-print">
      <DocumentTop company={<DocumentCompanyBlock withDecision />} />
      <div className="document__facts work-order-print__dates">
        <p>Datum početka: {formatPrintDate(order.startDate)}</p>
        <p>Datum završetka: {formatPrintDate(order.endDate)}</p>
      </div>
      <h2 className="work-order-print__title">
        Radni nalog broj: <span>{order.number}</span>
      </h2>
      <dl className="work-order-print__facts">
        <dt>Tip radnog naloga:</dt>
        <dd>{order.type}</dd>
        <dt>Opis:</dt>
        <dd>{order.description}</dd>
      </dl>

      <Section title="Ambalaža:">
        <table className="document-table">
          <colgroup>
            <col />
            <col style={{ width: '21%' }} />
          </colgroup>
          <thead>
            <tr>
              <th>Naziv ambalaže</th>
              <th>Količina</th>
            </tr>
          </thead>
          <tbody>
            {packaging.map((p) => (
              <tr key={p.id}>
                <td>{p.packagingName}</td>
                <td className="is-num">{p.quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Rad:">
        <table className="document-table">
          <colgroup>
            <col />
            <col style={{ width: '14%' }} />
            <col style={{ width: '18%' }} />
            <col style={{ width: '18%' }} />
          </colgroup>
          <thead>
            <tr>
              <th>Broj radnika</th>
              <th>Cena sata</th>
              <th>Broj sati</th>
              <th>Ukupan broj sati</th>
            </tr>
          </thead>
          <tbody>
            {labor.map((l) => (
              <tr key={l.id}>
                <td className="is-num">{formatDecimal(l.workers)}</td>
                <td className="is-num">{formatDecimal(l.hourlyRate)}</td>
                <td className="is-num">{formatDecimal(l.hours)}</td>
                <td className="is-num">{formatDecimal(l.totalHours)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Učinci:">
        <table className="document-table">
          <colgroup>
            <col />
            <col style={{ width: '21%' }} />
          </colgroup>
          <thead>
            <tr>
              <th>Naziv artikla</th>
              <th>Količina</th>
            </tr>
          </thead>
          <tbody>
            {outputs.map((o) => (
              <tr key={o.id}>
                <td>{o.fruitName}</td>
                <td className="is-num">{formatDecimal(o.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
    </article>
  )
}
