import type { GridColumn } from '../../components/DataGrid'
import { formatDecimal } from '../../utils/formatNumber'
import { formatGridDate } from '../../utils/formatDate'

// UI preview (docs/screens/COMMON.md, "UI Previews"): invented documents for
// the "Prenos u knjigovodstvo" grid. No real people: the JMBG / PIB values are
// made up and not valid numbers.

export type ExportFilter = 'all' | 'farmers' | 'companies'

export interface ExportRow {
  /** "Redni broj" */
  no: number
  /** "Od datuma" / "Do datuma": the period the transfer covers, "YYYY-MM-DD". */
  from: string
  to: string
  /** "Opis dokumenta" */
  description: string
  /** "Broj otk.lista": the receipt note number. */
  receiptNumber: string
  /** "JMBG": a farmer's personal number, or a company's PIB (TODO: confirm). */
  personalId: string
  /** "Datum dokumenta" */
  documentDate: string
  /** "Valuta": the payment due date. */
  dueDate: string
  /** "Vrsta dokumenta" */
  documentType: string
  /** "Nabavna vrednost" */
  purchaseValue: number
  /** "Ulazni PDV posebna stopa" */
  inputVat: number
  /** "Lokacija": the purchase point. */
  location: string
  /** Registered farm (polj. proizvođač) or company (firma); decides the filter. */
  company: boolean
}

const row = (
  no: number,
  description: string,
  receiptNumber: string,
  personalId: string,
  documentDate: string,
  dueDate: string,
  documentType: string,
  purchaseValue: number,
  location: string,
  company = false,
): ExportRow => ({
  no,
  from: '2026-12-01',
  to: '2026-12-15',
  description,
  receiptNumber,
  personalId,
  documentDate,
  dueDate,
  documentType,
  purchaseValue,
  inputVat: Math.round(purchaseValue * 10) / 100,
  location,
  company,
})

export const SAMPLE_ROWS: ExportRow[] = [
  row(1, 'Otkup maline', '9536/1', '0101990700001', '2026-12-01', '2027-01-30', 'Otkupni list', 48250, 'Subotica'),
  row(2, 'Otkup višnje', '9537/2', '1502985700002', '2026-12-02', '2027-01-31', 'Otkupni list', 12600.5, 'Caric'),
  row(3, 'Otkup kupine', '9538/1', '2003978700003', '2026-12-03', '2027-02-01', 'Otkupni list', 7340, 'Subotica'),
  row(4, 'Malina, faktura 114', '114/26', '109876543', '2026-12-04', '2026-12-19', 'Ulazna faktura', 215400, 'KOTRAZA', true),
  row(5, 'Otkup jagode', '9539/3', '0507992700004', '2026-12-05', '2027-02-03', 'Otkupni list', 3125.75, 'KOTRAZA'),
  row(6, 'Višnja, faktura 2026-58', '2026-58', '108765432', '2026-12-08', '2026-12-23', 'Ulazna faktura', 98760, 'Caric', true),
  row(7, 'Otkup borovnice', '9540/1', '3011969700005', '2026-12-10', '2027-02-08', 'Otkupni list', 156000, 'Subotica'),
  row(8, 'Otkup maline', '9541/2', '1208981700006', '2026-12-12', '2027-02-10', 'Otkupni list', 920, 'Caric'),
  row(9, 'Kupina, faktura 77', '77/2026', '107654321', '2026-12-14', '2026-12-29', 'Ulazna faktura', 64300.4, 'Subotica', true),
  row(10, 'Otkup šljive', '9542/1', '2506975700007', '2026-12-15', '2027-02-13', 'Otkupni list', 22180, 'KOTRAZA'),
]

/** A date column: shown as "1.12.2026", sorted by date. */
const date = (value: (r: ExportRow) => string): Pick<GridColumn<ExportRow>, 'value' | 'sortValue'> => ({
  value: (r) => formatGridDate(value(r)),
  sortValue: (r) => Number(value(r).replaceAll('-', '')),
})

const amount = (value: (r: ExportRow) => number): Pick<GridColumn<ExportRow>, 'value' | 'sortValue' | 'align'> => ({
  value: (r) => formatDecimal(value(r)),
  sortValue: value,
  align: 'right',
})

export const EXPORT_COLUMNS: GridColumn<ExportRow>[] = [
  { id: 'no', label: 'Redni broj', width: 95, value: (r) => String(r.no), sortValue: (r) => r.no, align: 'right' },
  { id: 'from', label: 'Od datuma', width: 95, ...date((r) => r.from) },
  { id: 'to', label: 'Do datuma', width: 95, ...date((r) => r.to) },
  { id: 'description', label: 'Opis dokumenta', value: (r) => r.description },
  { id: 'receiptNumber', label: 'Broj otk.lista', width: 110, value: (r) => r.receiptNumber },
  { id: 'personalId', label: 'JMBG', width: 110, value: (r) => r.personalId },
  { id: 'documentDate', label: 'Datum dokumenta', width: 120, ...date((r) => r.documentDate) },
  { id: 'dueDate', label: 'Valuta', width: 90, ...date((r) => r.dueDate) },
  { id: 'documentType', label: 'Vrsta dokumenta', width: 120, value: (r) => r.documentType },
  { id: 'purchaseValue', label: 'Nabavna vrednost', width: 130, ...amount((r) => r.purchaseValue) },
  { id: 'inputVat', label: 'Ulazni PDV posebna stopa', width: 140, ...amount((r) => r.inputVat) },
  { id: 'location', label: 'Lokacija', width: 95, value: (r) => r.location },
]
