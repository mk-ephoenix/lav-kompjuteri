import { Barcode } from '../../components/Barcode'
import { formatPrintDate, formatPrintTimestamp } from '../../utils/formatDate'
import { parseDecimal } from '../../utils/formatNumber'
import { palletBarcodeText } from '../../utils/palletBarcode'
import type { SheetDraft } from './draft'
import { SAMPLE_FRUITS, SAMPLE_PACKAGING } from './sampleData'

// The printed pallet label of Presipanje (docs/screens/pallet-sheet, "Generated
// Documents & Printouts"), as the old printout: the number and the goods in
// large type, NETO = bruto − ram palete − ambalaža, the sheet's details, a
// barcode of the number and the print date, and the print time under a rule.

const round2 = (n: number) => Math.round(n * 100) / 100
const count = (text: string) => Number.parseInt(text, 10) || 0
/** Weights as the old label shows them: "5", "4.5", "-5.5". */
const weight = (n: number) => String(round2(n))

interface PalletSheetPrintoutProps {
  sheet: SheetDraft
  printedAt: Date
}

export function PalletSheetPrintout({ sheet, printedAt }: PalletSheetPrintoutProps) {
  const fruit = SAMPLE_FRUITS.find((f) => f.id === sheet.fruitId)
  const box = SAMPLE_PACKAGING.find((p) => p.id === sheet.boxId)
  const bag = SAMPLE_PACKAGING.find((p) => p.id === sheet.bagId)
  const newBoxes = count(sheet.newBoxes)
  const usedBoxes = count(sheet.usedBoxes)
  const newBags = count(sheet.newBags)
  const usedBags = count(sheet.usedBags)
  const palletWeight = parseDecimal(sheet.palletWeight) ?? 0
  const gross = parseDecimal(sheet.gross) ?? 0
  const packaging = (newBoxes + usedBoxes) * (box?.weight ?? 0) + (newBags + usedBags) * (bag?.weight ?? 0)
  const net = gross - palletWeight - packaging
  const barcode = palletBarcodeText(sheet.number, printedAt)

  return (
    <article className="sheet-label">
      <h2 className="sheet-label__number">PL {sheet.number}</h2>
      <p className="sheet-label__box sheet-label__fruit">{fruit?.name}</p>
      <div className="sheet-label__box sheet-label__net">
        <span>NETO:</span>
        <strong>{weight(net)}</strong>
      </div>

      <table className="sheet-label__table">
        <colgroup>
          <col style={{ width: '38%' }} />
          <col style={{ width: '31%' }} />
          <col />
        </colgroup>
        <tbody>
          <tr>
            <th>Datum:</th>
            <td colSpan={2}>{formatPrintDate(sheet.date)}</td>
          </tr>
          <tr>
            <th>Sledljivost:</th>
            <td colSpan={2} className="sheet-label__small">
              {sheet.sourcePallets}
            </td>
          </tr>
          <tr>
            <th>Naziv robe:</th>
            <td colSpan={2}>{fruit?.name}</td>
          </tr>
          <tr>
            <th>Kvalitet:</th>
            <td colSpan={2}>
              <b>{sheet.quality}</b>
            </td>
          </tr>
          <tr>
            <th>Težina ram palete</th>
            <td colSpan={2}>{weight(palletWeight)}</td>
          </tr>
          <tr>
            <th>Bruto težina:</th>
            <td colSpan={2}>{weight(gross)}</td>
          </tr>
          <tr>
            <th>Kutija ( {box?.name})</th>
            <td>N: {newBoxes}</td>
            <td>P: {usedBoxes}</td>
          </tr>
          <tr>
            <th>Kese ({bag?.name})</th>
            <td>N: {newBags}</td>
            <td>P: {usedBags}</td>
          </tr>
          <tr>
            <td colSpan={3} className="sheet-label__barcode">
              <Barcode value={barcode} moduleMm={0.3} />
              <span>{barcode}</span>
            </td>
          </tr>
        </tbody>
      </table>

      <footer className="sheet-label__footer">{formatPrintTimestamp(printedAt)}</footer>
    </article>
  )
}
