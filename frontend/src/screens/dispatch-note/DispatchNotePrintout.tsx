import { DocumentTop, PartyBox, SignatureLine } from '../../components/DocumentHeader'
import { useCompany } from '../../hooks/useCompany'
import { formatPrintDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'
import type { NoteDraft } from './draft'
import type { DispatchItem } from './sampleData'

// The printed dispatch note (docs/screens/dispatch-note, "Generated Documents &
// Printouts"), as the old printout: company and customer box, dates and
// places, the items with an UKUPNO row, the note, the transport and signature
// block at the bottom of the page and the print time.

const round2 = (n: number) => Math.round(n * 100) / 100
const sum = (items: readonly DispatchItem[], value: (i: DispatchItem) => number) =>
  round2(items.reduce((s, i) => s + value(i), 0))
const time = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
const printDay = (d: Date) => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`

interface DispatchNotePrintoutProps {
  note: NoteDraft
  items: readonly DispatchItem[]
  printedAt: Date
}

export function DispatchNotePrintout({ note, items, printedAt }: DispatchNotePrintoutProps) {
  const company = useCompany()
  return (
    <article className="document document--page dispatch-print">
      <DocumentTop>
        <PartyBox label="Kupac:" name={note.customerName} address={note.customerAddress} taxId={note.taxId} />
      </DocumentTop>
      <div className="document__facts">
        <p>Datum: {formatPrintDate(note.date)}</p>
        <p>Utovarna temperatura: {note.loadingTemperature} C°</p>
        <br />
        <p>Mesto utovara: {note.loadingPlace}</p>
        <p>Mesto istovara: {note.unloadingPlace}</p>
      </div>
      <h2 className="document__title">Otpremnica broj:{note.number}</h2>

      <table className="document-table dispatch-print__items">
        <colgroup>
          <col style={{ width: '8%' }} />
          <col />
          <col style={{ width: '6%' }} />
          <col style={{ width: '14%' }} />
          <col style={{ width: '14%' }} />
          <col style={{ width: '12%' }} />
        </colgroup>
        <thead>
          <tr>
            <th>R.b.</th>
            <th>Naziv</th>
            <th>Jm</th>
            <th>Bruto</th>
            <th>Neto</th>
            <th>Broj kutija</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, i) => (
            <tr key={item.id}>
              <td className="is-num">{i + 1}</td>
              <td>{item.articleName}</td>
              <td className="is-num">kg</td>
              <td className="is-num">{formatDecimal(item.gross)}</td>
              <td className="is-num">{formatDecimal(item.net)}</td>
              <td className="is-num">{item.boxes}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="dispatch-print__total">
            <th colSpan={3}>UKUPNO:</th>
            <td className="is-num">{formatDecimal(sum(items, (i) => i.gross))}</td>
            <td className="is-num">{formatDecimal(sum(items, (i) => i.net))}</td>
            <td className="is-num">{sum(items, (i) => i.boxes)}</td>
          </tr>
        </tfoot>
      </table>
      {note.note && <p className="dispatch-print__note">{note.note}</p>}

      <div className="document__bottom dispatch-print__transport">
        <div>
          <SignatureLine label="Prevoznik" />
          <SignatureLine label="PIB prevoznika" />
        </div>
        <div className="dispatch-print__driver">
          <p>
            Vozač: <u>{note.driverName}</u>
          </p>
          <p>
            BrojLK: <u>{note.driverIdCard}</u>
          </p>
          <p>
            Vozilo: <u>{note.vehicle}</u>
          </p>
          <SignatureLine label="Potpis:" />
        </div>
        <div>
          <p className="dispatch-print__heading">Robu primio</p>
          <SignatureLine label="Potpis:" />
          <SignatureLine label="Broj l.k.:" />
        </div>
        <div>
          <p className="dispatch-print__heading">Robu izdao</p>
          <SignatureLine />
        </div>
      </div>
      <footer className="document__footer">
        <span>
          Vreme: {time(printedAt)} &nbsp; {printDay(printedAt)}
        </span>
        <span>{company.name}</span>
        <span />
      </footer>
    </article>
  )
}
