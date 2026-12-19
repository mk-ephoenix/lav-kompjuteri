import { DocumentTop, PartyBox, SignatureLine } from '../../components/DocumentHeader'
import { amountInWords } from '../../utils/amountInWords'
import { formatPrintDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'
import type { InvoiceDraft } from './useInvoiceEntry'
import { itemBase, itemSalePrice, itemVat, type InvoiceItem } from './sampleData'

// The printed invoice, `Račun` (docs/screens/invoice-delivery-note, "Generated
// Documents & Printouts"), as the old printout: company and customer box, the
// dates and places, the items, the amount in words and the summary box, the
// fixed notes, the invoice's note and the signatures.

const round2 = (n: number) => Math.round(n * 100) / 100
const sum = (items: readonly InvoiceItem[], value: (i: InvoiceItem) => number) =>
  round2(items.reduce((s, i) => s + value(i), 0))
const num = formatDecimal

/** The terms printed on every invoice. */
const TERMS = [
  '-Za dane kašnjena obračunava se zakonska kamata',
  '-Potpisivanjem računa kupac potvrđuje da je izvršio organoleptički i kvantitativni prijem robe. Naknadne reklamacije ne uvažavamo.',
]

interface InvoicePrintoutProps {
  invoice: InvoiceDraft
  items: readonly InvoiceItem[]
}

export function InvoicePrintout({ invoice, items }: InvoicePrintoutProps) {
  const gross = sum(items, (i) => i.quantity * i.price)
  const base = sum(items, itemBase)
  const vat = sum(items, itemVat)
  const total = round2(base + vat)
  return (
    <article className="document invoice-print">
      <DocumentTop>
        <PartyBox label="Kupac:" name={invoice.customerName} address={invoice.customerAddress} taxId={invoice.taxId} />
      </DocumentTop>
      <div className="document__facts">
        <p>Datum: {formatPrintDate(invoice.date)}</p>
        <p>Valuta: {formatPrintDate(invoice.dueDate)}</p>
        <p>DPO: {formatPrintDate(invoice.turnoverDate)}</p>
        <p>Mesto izdavanja: {invoice.loadingPlace}</p>
        <p>Mesto prometa: {invoice.unloadingPlace}</p>
      </div>
      <h2 className="document__title">Račun broj:{invoice.number}</h2>

      <table className="document-table invoice-print__items">
        <colgroup>
          <col />
          <col style={{ width: '8%' }} />
          <col style={{ width: '4%' }} />
          <col style={{ width: '8%' }} />
          <col style={{ width: '8%' }} />
          <col style={{ width: '9%' }} />
          <col style={{ width: '5%' }} />
          <col style={{ width: '8%' }} />
          <col style={{ width: '8%' }} />
          <col style={{ width: '10%' }} />
        </colgroup>
        <thead>
          <tr>
            <th>Naziv</th>
            <th>Količina</th>
            <th>Jm</th>
            <th>Cena bez PDV-a</th>
            <th>Rabat %</th>
            <th>Osnovica</th>
            <th>PDV %</th>
            <th>PDV</th>
            <th>Prodajna cena</th>
            <th>Vrednost</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id}>
              <td className="invoice-print__name">{i.articleName}</td>
              <td className="is-num">{num(i.quantity)}</td>
              <td className="is-num">{i.unit}</td>
              <td className="is-num">{num(i.price)}</td>
              <td className="is-num">{num(i.discount)}</td>
              <td className="is-num">{num(itemBase(i))}</td>
              <td className="is-num">{num(i.vatRate)}</td>
              <td className="is-num">{num(itemVat(i))}</td>
              <td className="is-num">{num(itemSalePrice(i))}</td>
              <td className="is-num">{num(round2(itemBase(i) + itemVat(i)))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="invoice-print__sums">
        <p className="invoice-print__words">Slovima:{amountInWords(total)}</p>
        <table className="invoice-print__summary">
          <tbody>
            <tr>
              <th>Vrednost bez popusta</th>
              <td>{num(gross)}</td>
            </tr>
            <tr>
              <th>Obračunati popust</th>
              <td>{num(round2(gross - base))}</td>
            </tr>
            <tr>
              <th>Poreska osnovica</th>
              <td>{num(base)}</td>
            </tr>
            <tr>
              <th>PDV</th>
              <td>{num(vat)}</td>
            </tr>
            <tr className="invoice-print__grand">
              <th>Ukupno za naplatu</th>
              <td>{num(total)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="invoice-print__terms">
        <p>Napomena:</p>
        {TERMS.map((t) => (
          <p key={t}>{t}</p>
        ))}
      </div>
      {invoice.note && <p className="invoice-print__note">{invoice.note}</p>}

      <div className="invoice-print__signatures">
        <SignatureLine label="Robu fakturisao" />
        <p className="invoice-print__stamp">M.P.</p>
        <SignatureLine label="Odgovorno lice" />
      </div>
      <div className="invoice-print__transport">
        <div>
          <p>
            Vozač: <u>{invoice.driver}</u>
          </p>
          <p>
            Vozilo: <u>{invoice.vehicle}</u>
          </p>
          <SignatureLine label="Potpis:" />
        </div>
        <div>
          <p className="invoice-print__heading">Robu primio</p>
          <SignatureLine label="Potpis:" />
          <SignatureLine label="Broj l.k.:" />
        </div>
      </div>
    </article>
  )
}
