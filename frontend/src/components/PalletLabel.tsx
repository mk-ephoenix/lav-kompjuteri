import { formatPrintDate, formatPrintTimestamp } from '../utils/formatDate'
import { formatDecimal } from '../utils/formatNumber'
import { Barcode } from './Barcode'
import './PalletLabel.css'

// "Štampaj IP": the pallet label of one receipt-note item
// (docs/screens/receipt-note, last screenshot). One A4 page.

export interface PalletLabelData {
  /** Receipt note number ("99"). */
  number: string
  /** "YYYY-MM-DD" of the receipt note. */
  date: string
  fruitName: string
  net: number
  /** "Broj gajbica": the item's new crates issued ("Izdato novih"). */
  crates: number
  printedAt: Date
}

/** Barcode text: the note's number before any "/" (at least 4 digits) + the print date as ddmmyyyy, e.g. "009917122026". */
function palletBarcode(number: string, printedAt: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const digits = (/^\d+/.exec(number.trim())?.[0] ?? '').padStart(4, '0')
  return `${digits}${pad(printedAt.getDate())}${pad(printedAt.getMonth() + 1)}${printedAt.getFullYear()}`
}

export function PalletLabel({ data }: { data: PalletLabelData }) {
  const barcode = palletBarcode(data.number, data.printedAt)
  return (
    <div className="pallet-label">
      <p className="pallet-label__number">IP {data.number}</p>
      <p className="pallet-label__fruit">{data.fruitName}</p>
      <p className="pallet-label__net">{formatDecimal(data.net)}</p>
      <p className="pallet-label__net-caption">NETO TEŽINA</p>
      <table className="pallet-label__table">
        <tbody>
          <tr>
            <th>Datum:</th>
            <td>{formatPrintDate(data.date)}</td>
          </tr>
          <tr>
            <th>{data.fruitName}</th>
            <td>{formatDecimal(data.net)} kg.</td>
          </tr>
          <tr>
            <th>Broj gajbica:</th>
            <td>{data.crates}</td>
          </tr>
        </tbody>
      </table>
      <div className="pallet-label__barcode">
        <Barcode value={barcode} moduleMm={0.35} />
        <span>{barcode}</span>
      </div>
      <p className="pallet-label__footer">{formatPrintTimestamp(data.printedAt)}</p>
    </div>
  )
}
