import { Barcode } from '../../components/Barcode'
import { CompanyBlock } from '../../components/CompanyReport'
import type { Pallet, PalletItem } from '../../types/pallet'
import { formatPrintDate, formatPrintTimestamp, formatShortDate, parseIsoDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'

// "Štampaj paletni list" (docs/screens/pallet-forming, "Generated Documents &
// Printouts"): one pallet sheet on A4 portrait, as the old printout. A
// document, so no "*** Kraj izveštaja ***". "n / m" is printed in the page's
// bottom-right margin (the `pallet-sheet` page rule in PalletFormingScreen.css).

const pad2 = (n: number) => String(n).padStart(2, '0')

/** Text Code 128 can encode: diacritics dropped ("Š" -> "S", "Č"/"Ć" -> "C", "Đ" -> "DJ"). */
const withoutDiacritics = (text: string) =>
  text
    .replace(/Đ/g, 'DJ')
    .replace(/đ/g, 'dj')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')

/**
 * The sheet number (without diacritics) padded with "0" to 4 characters + its
 * date as ddmmyyyy: "SJ4" -> "0SJ418122026". Encoded and printed under the bars.
 */
function palletBarcode(p: Pallet): string {
  const date = parseIsoDate(p.date)
  const day = date ? `${pad2(date.getDate())}${pad2(date.getMonth() + 1)}${date.getFullYear()}` : ''
  return `${withoutDiacritics(p.number).padStart(4, '0')}${day}`
}

const round2 = (n: number) => Math.round(n * 100) / 100

interface PalletPrintoutProps {
  pallet: Pallet
  items: readonly PalletItem[]
  printedAt: Date
}

export function PalletPrintout({ pallet, items, printedAt }: PalletPrintoutProps) {
  const barcode = palletBarcode(pallet)
  const net = round2(items.reduce((sum, it) => sum + it.net, 0))
  const crates = items.reduce((sum, it) => sum + it.crates, 0)
  return (
    <div className="pallet-printout">
      <header className="pallet-printout__header">
        <CompanyBlock withBankAccount />
        <dl className="pallet-printout__printed">
          <dt>Datum štampe</dt>
          <dd>{formatShortDate(printedAt)}</dd>
          <dt>Vreme štampe</dt>
          <dd>
            {pad2(printedAt.getHours())}:{pad2(printedAt.getMinutes())}
          </dd>
        </dl>
      </header>

      <div className="pallet-printout__title">
        <span>Formiranje palete:</span>
        <span className="pallet-printout__number">{pallet.number}</span>
      </div>

      <div className="pallet-printout__description">
        <span className="pallet-printout__small">Opis</span>
        <span className="pallet-printout__fruit">{pallet.fruitName}</span>
      </div>

      <div className="pallet-printout__summary">
        <dl className="pallet-printout__left">
          <dt className="pallet-printout__strong">Popunjenost kom.</dt>
          <dd>{pallet.crates}</dd>
          <dt className="pallet-printout__strong">Datum</dt>
          <dd>{formatPrintDate(pallet.date)}</dd>
          <dt>Artikl</dt>
          <dd>
            ({pallet.fruitId}) {pallet.fruitName}
          </dd>
        </dl>
        <dl className="pallet-printout__right">
          <dt className="pallet-printout__large">Masa neto robe</dt>
          <dd className="pallet-printout__large">{formatDecimal(pallet.netMass)}</dd>
          <dt>Masa palete</dt>
          <dd>{formatDecimal(pallet.palletWeight)}</dd>
          <dt>Masa ambalaže</dt>
          <dd>{formatDecimal(pallet.packagingMass)}</dd>
          <dt className="pallet-printout__gross">Bruto masa</dt>
          <dd className="pallet-printout__gross">{Math.round(pallet.gross)}</dd>
        </dl>
      </div>

      <table className="pallet-printout__table">
        <colgroup>
          <col style={{ width: '11%' }} />
          <col style={{ width: '13%' }} />
          <col />
          <col style={{ width: '14%' }} />
          <col style={{ width: '11%' }} />
        </colgroup>
        <thead>
          <tr>
            <th>Otkupni list</th>
            <th>Komintent sifra</th>
            <th>Komintent ime</th>
            <th>Neto kolicina</th>
            <th>Ambalaža</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.id}>
              <td>{it.receiptNoteNumber}</td>
              <td>{it.supplierCode}</td>
              <td>{it.supplierName}</td>
              <td className="pallet-printout__num">{formatDecimal(it.net)}</td>
              <td className="pallet-printout__num">{it.crates}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3} className="pallet-printout__count">
              Broj stavki: {items.length}
            </td>
            <td className="pallet-printout__num pallet-printout__sum">{formatDecimal(net)}</td>
            <td className="pallet-printout__num pallet-printout__sum">{crates}</td>
          </tr>
        </tfoot>
      </table>

      <footer className="pallet-printout__footer">
        <div className="pallet-printout__bottom">
          <div className="pallet-printout__signature">
            <span>Potpis</span>
            <span className="pallet-printout__line" />
          </div>
          <div className="pallet-printout__barcode">
            <Barcode value={barcode} moduleMm={0.4} />
            <span>{barcode}</span>
          </div>
        </div>
        <p className="pallet-printout__timestamp">{formatPrintTimestamp(printedAt)}</p>
      </footer>
    </div>
  )
}
