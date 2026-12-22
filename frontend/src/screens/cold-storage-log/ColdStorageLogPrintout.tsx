import { DocumentCompanyBlock, DocumentTop, SignatureLine } from '../../components/DocumentHeader'
import { formatPrintDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'
import type { ColdStorageLogDraft, RequisitionRow } from './sampleData'

// The printed daily cold storage log (docs/screens/cold-storage-log,
// "Generated Documents & Printouts"), as the old printout: company block
// without a bank account, date / work order / shift top right, the title, the
// goods taken from the cold room, the downtime box and three signatures at the
// bottom of the page.

interface ColdStorageLogPrintoutProps {
  log: ColdStorageLogDraft
  rows: readonly RequisitionRow[]
}

export function ColdStorageLogPrintout({ log, rows }: ColdStorageLogPrintoutProps) {
  const date = formatPrintDate(log.date)
  return (
    <article className="document document--page cold-log-print">
      <DocumentTop company={<DocumentCompanyBlock withDecision withBankAccount={false} />}>
        <div className="cold-log-print__corner">
          <p>Datum:{date}</p>
          <p>Radni nalog:{log.workOrderNumber}</p>
          <p>Smena:{log.shift}</p>
        </div>
      </DocumentTop>
      <h2 className="cold-log-print__title">Dnevna evidencija rada hladnjače</h2>
      <p className="cold-log-print__date">Za datum:{date}</p>

      <p className="cold-log-print__heading">TREBOVANO IZ KOMORE</p>
      <table className="document-table cold-log-print__table">
        <colgroup>
          <col style={{ width: '6%' }} />
          <col style={{ width: '24%' }} />
          <col style={{ width: '10%' }} />
          <col />
        </colgroup>
        <thead>
          <tr>
            <th>R.b.</th>
            <th>Vrsta sirovine-poluproizvoda</th>
            <th>
              Količina
              <br />
              (br.gajbica) /kg
            </th>
            <th>Redni br.palete/ Br.otkupnog lista</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id}>
              <td className="is-num">{i + 1}</td>
              <td>{r.fruitName}</td>
              <td>{Number.isInteger(r.quantity) ? r.quantity : formatDecimal(r.quantity)}</td>
              <td>{r.references.join('; ')}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="cold-log-print__downtime" aria-label="Zastoj">
        <p className="cold-log-print__downtime-label">Zastoj</p>
        <p className="cold-log-print__box">
          <b>Vrsta zastoja:</b> {log.downtimeType}
        </p>
        <p className="cold-log-print__box cold-log-print__details">
          <b>Vreme,opis i razlozi zastoja :</b> {log.downtimeDetails}
        </p>
      </section>

      <div className="document__bottom cold-log-print__signatures">
        <SignatureLine caption="(viljuškarista)" />
        <SignatureLine caption="(smenovodja)" />
        <SignatureLine caption="(rukovodilac proizvodnje)" />
      </div>
    </article>
  )
}
