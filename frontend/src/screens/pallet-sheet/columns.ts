import type { GridColumn } from '../../components/DataGrid'
import { formatGridDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'
import type { PalletSheet } from './sampleData'

// Grid columns of the Paletni list (Presipanje) screen
// (docs/screens/pallet-sheet/DESCRIPTION.md); widths as in the old app.

export const sheetKey = (s: PalletSheet) => s.number

function decimal(id: string, label: string, width: number, get: (s: PalletSheet) => number): GridColumn<PalletSheet> {
  return { id, label, width, align: 'right', value: (s) => formatDecimal(get(s)), sortValue: get }
}

function whole(id: string, label: string, width: number, get: (s: PalletSheet) => number): GridColumn<PalletSheet> {
  return { id, label, width, align: 'right', value: (s) => String(get(s)), sortValue: get }
}

export const SHEET_COLUMNS: GridColumn<PalletSheet>[] = [
  { id: 'number', label: 'Broj', width: 60, value: (s) => s.number },
  {
    id: 'date',
    label: 'Datum',
    width: 85,
    align: 'right',
    value: (s) => formatGridDate(s.date),
    sortValue: (s) => Date.parse(s.date),
  },
  { id: 'sourcePallets', label: 'Palete za presipanje', width: 125, value: (s) => s.sourcePallets },
  { id: 'fruitId', label: 'Sifra robe', width: 75, align: 'right', value: (s) => String(s.fruitId), sortValue: (s) => s.fruitId },
  { id: 'fruitName', label: 'Naziv robe', width: 150, value: (s) => s.fruitName },
  { id: 'quality', label: 'Kvalitet', width: 110, value: (s) => s.quality },
  decimal('palletWeight', 'Tezina ram palete', 105, (s) => s.palletWeight),
  decimal('gross', 'Bruto tezina', 85, (s) => s.gross),
  decimal('packagingWeight', 'Tezina ambalaze', 105, (s) => s.packagingWeight),
  { id: 'boxId', label: 'Šifra kutija', width: 80, align: 'right', value: (s) => String(s.boxId), sortValue: (s) => s.boxId },
  { id: 'bagId', label: 'Šifra kesa', width: 75, align: 'right', value: (s) => String(s.bagId), sortValue: (s) => s.bagId },
  { id: 'boxName', label: 'Naziv kutija', width: 145, value: (s) => s.boxName },
  { id: 'bagName', label: 'Naziv kesa', width: 145, value: (s) => s.bagName },
  whole('newBoxes', 'Novih kutija', 80, (s) => s.newBoxes),
  whole('usedBoxes', 'Polovnih kutija', 90, (s) => s.usedBoxes),
  whole('newBags', 'Novih kesa', 75, (s) => s.newBags),
  whole('usedBags', 'Polovnih kesa', 90, (s) => s.usedBags),
]
