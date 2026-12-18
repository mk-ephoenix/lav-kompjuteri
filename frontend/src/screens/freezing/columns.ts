import type { GridColumn, GridTotals } from '../../components/DataGrid'
import type { PrintColumn } from '../../components/ScreenChrome'
import type { Freezing, Pallet } from '../../types/freezing'
import { formatPrintDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'

// Grid and grid-printout columns of the Zamrzavanje screen
// (docs/screens/freezing/DESCRIPTION.md). Dates are dd.mm.gggg.

export const freezingKey = (f: Freezing) => String(f.id)
export const palletKey = (p: Pallet) => String(p.id)

const dateSort = (iso: string) => (iso === '' ? 0 : Date.parse(iso))

const palletNumber = (width: number): GridColumn<Pallet> => ({
  id: 'number',
  label: 'Broj paletnog lista',
  width,
  align: 'right',
  value: (p) => p.number,
})
const gross = (width: number): GridColumn<Pallet> => ({
  id: 'gross',
  label: 'Bruto',
  width,
  align: 'right',
  value: (p) => formatDecimal(p.gross),
  sortValue: (p) => p.gross,
})

/** "Formirane palete": the pallets on no freezing. Artikli takes the leftover width. */
export const FORMED_COLUMNS: GridColumn<Pallet>[] = [
  palletNumber(75),
  {
    id: 'date',
    label: 'Datum',
    width: 80,
    align: 'right',
    value: (p) => formatPrintDate(p.date),
    sortValue: (p) => dateSort(p.date),
  },
  { id: 'fruitName', label: 'Artikli', value: (p) => p.fruitName },
  gross(85),
]

/** "Palete za zamrzavanje" and "Zamrznute palete": the pallets on one freezing. */
export const FROZEN_COLUMNS: GridColumn<Pallet>[] = [
  palletNumber(110),
  gross(100),
  {
    id: 'crates',
    label: 'Gajbica',
    width: 85,
    align: 'right',
    value: (p) => String(p.crates),
    sortValue: (p) => p.crates,
  },
]

const round2 = (n: number) => Math.round(n * 100) / 100

/** "Ukupno" under the pallets of a freezing: the sums of Bruto and Gajbica. */
export const PALLET_TOTALS: GridTotals<Pallet> = {
  label: 'Ukupno',
  values: (rows) => ({
    gross: formatDecimal(round2(rows.reduce((sum, p) => sum + p.gross, 0))),
    crates: String(rows.reduce((sum, p) => sum + p.crates, 0)),
  }),
}

const temperature = (id: 'onTemperature' | 'offTemperature'): GridColumn<Freezing> => ({
  id,
  label: 'Temp.',
  width: 60,
  align: 'right',
  value: (f) => formatDecimal(f[id]),
  sortValue: (f) => f[id],
})

/** "Zamrzavanja" on Listanje zamrzavanja; no column fills, the grid scrolls sideways. */
export const FREEZING_COLUMNS: GridColumn<Freezing>[] = [
  { id: 'number', label: 'Broj', width: 60, align: 'right', value: (f) => String(f.number), sortValue: (f) => f.number },
  { id: 'tunnel', label: 'Tunel', width: 55, value: (f) => f.tunnel },
  {
    id: 'onDate',
    label: 'Datum uključenja',
    width: 90,
    align: 'right',
    value: (f) => formatPrintDate(f.onDate),
    sortValue: (f) => dateSort(f.onDate),
  },
  { id: 'onTime', label: 'Vreme uklj.', width: 65, align: 'right', value: (f) => f.onTime },
  temperature('onTemperature'),
  { id: 'onPerson', label: 'Uključio', width: 130, value: (f) => f.onPerson },
  {
    id: 'offDate',
    label: 'Datum isklj.',
    width: 90,
    align: 'right',
    value: (f) => formatPrintDate(f.offDate),
    sortValue: (f) => dateSort(f.offDate),
  },
  { id: 'offTime', label: 'Vreme isklj.', width: 65, align: 'right', value: (f) => f.offTime },
  temperature('offTemperature'),
  { id: 'offPerson', label: 'Isključio', width: 130, value: (f) => f.offPerson },
  { id: 'thawStart', label: 'Otapanje', width: 70, align: 'right', value: (f) => f.thawStart },
  { id: 'thawEnd', label: 'Otapanje završetak', width: 80, align: 'right', value: (f) => f.thawEnd },
]

/** A grid's "Print..." uses its own columns. */
export function printColumns<T>(columns: GridColumn<T>[]): PrintColumn<T>[] {
  return columns.map((c) => ({ label: c.label, value: c.value, numeric: c.align === 'right' }))
}

/**
 * The printed "Zamrzavanja" list. Its two "Temp." columns get distinct
 * labels, because a printed list's columns are told apart by their label.
 */
export const FREEZING_PRINT_COLUMNS: PrintColumn<Freezing>[] = printColumns(FREEZING_COLUMNS).map((c, i) =>
  FREEZING_COLUMNS[i].id === 'onTemperature'
    ? { ...c, label: 'Temp. uklj.' }
    : FREEZING_COLUMNS[i].id === 'offTemperature'
      ? { ...c, label: 'Temp. isklj.' }
      : c,
)
