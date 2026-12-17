import { formatPrintDate } from '../utils/formatDate'
import { formatDecimal } from '../utils/formatNumber'
import { itemAmounts, paymentTypeLabel, sumAmounts } from '../utils/receiptAmounts'
import { CompanyBlock } from './CompanyReport'
import './ReceiptNotePrintout.css'

// "Štampaj prijemni list": the old report RPT_Prijemni_list_Firma
// (docs/screens/receipt-note): "Priznanica - Otkupni list" on the top half of
// an A4 page and the packaging "REVERS" on the bottom half.

export interface ReceiptPrintItem {
  id: number
  fruitName: string
  packagingId: number
  packagingName: string
  gross: number
  net: number
  price: number
  vatRate: number
  newReceived: number
  newIssued: number
  oldReceived: number
  oldIssued: number
}

export interface ReceiptPrintSupplier {
  code: string
  name: string
  address: string
  city: string
  taxId: string
  bankAccount: string
}

export interface ReceiptPrintBalance {
  goodsValue: number
  financialPaid: number
  goodsPaid: number
  balance: number
  packagingReceivedNew: number
  packagingReceivedOld: number
  packagingIssuedNew: number
  packagingIssuedOld: number
}

export interface ReceiptPrintData {
  number: string
  /** "YYYY-MM-DD" */
  date: string
  purchasePointName: string
  paymentDays: number
  paymentType: string
  note: string
  supplier: ReceiptPrintSupplier
  items: ReceiptPrintItem[]
  balance: ReceiptPrintBalance
}

const signed = (n: number) => `${n > 0 ? '+' : ''}${formatDecimal(n)}`

function SupplierBox({ supplier, withBankAccount }: { supplier: ReceiptPrintSupplier; withBankAccount: boolean }) {
  const place = [supplier.address, supplier.city].filter(Boolean).join(',  ')
  return (
    <div className="receipt-print__supplier">
      <p>{supplier.code}</p>
      <p className="receipt-print__supplier-name">{supplier.name}</p>
      {place && <p>{place}</p>}
      <p>PIB:{supplier.taxId}</p>
      {withBankAccount && <p>Tekući račun:{supplier.bankAccount}</p>}
    </div>
  )
}

function Signatures({ left, right }: { left: string; right: string }) {
  return (
    <div className="receipt-print__signatures">
      <span>({left})</span>
      <span className="receipt-print__stamp">M.P.</span>
      <span>({right})</span>
    </div>
  )
}

/** Packaging per kind, in packaging order ("1.Gajba 6/1", …), for the revers. */
function packagingRows(items: ReceiptPrintItem[]) {
  const rows = new Map<number, { name: string; newReceived: number; oldReceived: number; newIssued: number; oldIssued: number }>()
  for (const it of [...items].sort((a, b) => a.packagingId - b.packagingId)) {
    const row = rows.get(it.packagingId) ?? { name: it.packagingName, newReceived: 0, oldReceived: 0, newIssued: 0, oldIssued: 0 }
    row.newReceived += it.newReceived
    row.oldReceived += it.oldReceived
    row.newIssued += it.newIssued
    row.oldIssued += it.oldIssued
    rows.set(it.packagingId, row)
  }
  return [...rows.values()]
}

export function ReceiptNotePrintout({ data }: { data: ReceiptPrintData }) {
  const { items, balance, supplier } = data
  const totals = sumAmounts(items)
  const gross = items.reduce((s, it) => s + it.gross, 0)
  const net = items.reduce((s, it) => s + it.net, 0)
  const crates = items.reduce((s, it) => s + it.newReceived + it.oldReceived, 0)
  const paid = balance.financialPaid + balance.goodsPaid
  const issued = balance.packagingIssuedNew + balance.packagingIssuedOld
  const received = balance.packagingReceivedNew + balance.packagingReceivedOld
  const date = formatPrintDate(data.date)

  return (
    <div className="receipt-print">
      <section className="receipt-print__half">
        <div className="receipt-print__top">
          <CompanyBlock withBankAccount />
          <p className="receipt-print__place">{data.purchasePointName}</p>
        </div>
        <div className="receipt-print__heading">
          <h2>
            Priznanica - Otkupni list <u>{data.number}</u>
          </h2>
          <SupplierBox supplier={supplier} withBankAccount />
        </div>

        <table className="receipt-print__table">
          <thead>
            <tr>
              <th className="receipt-print__name">Naziv</th>
              <th>Bruto:</th>
              <th>Neto:</th>
              <th>Cena bez PDV</th>
              <th>Osnovica</th>
              <th>stopa</th>
              <th>Pdv</th>
              <th>Ukupno</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => {
              const a = itemAmounts(it)
              return (
                <tr key={it.id}>
                  <td>{it.fruitName}</td>
                  <td>{formatDecimal(it.gross)}</td>
                  <td>{formatDecimal(it.net)}</td>
                  <td>{formatDecimal(it.price)}</td>
                  <td>{formatDecimal(a.base)}</td>
                  <td>{it.vatRate}</td>
                  <td>{formatDecimal(a.vat)}</td>
                  <td>{formatDecimal(a.total)}</td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr>
              <td className="is-empty" />
              <td>{formatDecimal(gross)}</td>
              <td>{formatDecimal(net)}</td>
              <td className="is-empty" />
              <td>{formatDecimal(totals.base)}</td>
              <td className="is-empty" />
              <td>{formatDecimal(totals.vat)}</td>
              <td>{formatDecimal(totals.total)}</td>
            </tr>
          </tfoot>
        </table>

        <div className="receipt-print__summary">
          <div>
            <p>
              {date}, {data.purchasePointName}
            </p>
            <p className="receipt-print__gap">Način isplate: {paymentTypeLabel(data.paymentType)}</p>
            <p>Rok isplate: {data.paymentDays} dana.</p>
            <p className="receipt-print__gap">
              Prosečna težina gajbica: {crates > 0 ? formatDecimal(net / crates) : '0.00'} kg.
            </p>
          </div>
          <dl className="receipt-print__balance">
            <dt>Ukupna vrednost predate robe:</dt>
            <dd>{formatDecimal(balance.goodsValue)}</dd>
            <dt>Ukupno finansijsko/robno razduženje:</dt>
            <dd>{formatDecimal(paid)}</dd>
            <dt>Trenutno stanje prema dobavljaču:</dt>
            <dd>{signed(balance.balance)}</dd>
          </dl>
        </div>
        <Signatures left="robu primio" right="robu predao" />
        <p className="receipt-print__quality">Napomena o kvalitetu zaprimljene robe: {data.note}</p>
      </section>

      <section className="receipt-print__half receipt-print__half--revers">
        <div className="receipt-print__heading">
          <CompanyBlock withBankAccount />
          <SupplierBox supplier={supplier} withBankAccount={false} />
        </div>
        <div className="receipt-print__revers-title">
          <h2>
            REVERS BROJ: <u>{data.number}</u>
          </h2>
          <p>Datum:{date}</p>
        </div>
        <div className="receipt-print__revers">
          <table className="receipt-print__table receipt-print__packaging">
            <thead>
              <tr>
                <th rowSpan={2} className="receipt-print__name">
                  Ambalaža
                </th>
                <th colSpan={2}>Primljeno</th>
                <th colSpan={2}>Izdato</th>
              </tr>
              <tr>
                <th>Nova</th>
                <th>Stara</th>
                <th>Nova</th>
                <th>Stara</th>
              </tr>
            </thead>
            <tbody>
              {packagingRows(items).map((row, i) => (
                <tr key={row.name}>
                  <td>
                    {i + 1}.{row.name}
                  </td>
                  <td>{row.newReceived}</td>
                  <td>{row.oldReceived}</td>
                  <td>{row.newIssued}</td>
                  <td>{row.oldIssued}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="receipt-print__balance">
            <dt>Ukupno izdato ambalaže:</dt>
            <dd>{formatDecimal(issued)}</dd>
            <dt>Ukupno primljeno ambalaže:</dt>
            <dd>{formatDecimal(received)}</dd>
            <dt>Trenutno stanje:</dt>
            <dd>{formatDecimal(received - issued)}</dd>
            <dt className="receipt-print__of-which">Od toga:</dt>
            <dd />
            <dt>Novih:</dt>
            <dd>{formatDecimal(balance.packagingReceivedNew - balance.packagingIssuedNew)}</dd>
            <dt>Starih:</dt>
            <dd>{formatDecimal(balance.packagingReceivedOld - balance.packagingIssuedOld)}</dd>
          </dl>
        </div>
        <Signatures left="ambalažu izdao" right="ambalažu preuzeo" />
      </section>
    </div>
  )
}
