// UI preview: the summary reports' rows, computed from the sample deliveries
// (sampleData.ts). The real screen gets them from Go bindings.
import type { GridColumn, GridGroups, GridTotals } from '../../components/DataGrid'
import type { FilterOption } from '../../components/FilterBar'
import { formatDecimal } from '../../utils/formatNumber'
import { amounts, DELIVERIES, FRUITS, PAYOUTS, SUPPLIERS, findSupplier, fruitName, type SampleDelivery } from './sampleData'

/** "Poljoprivrednici" = suppliers without a PIB, "Firme" = with one. */
export type SupplierKind = 'farmers' | 'companies'

export const KIND_OPTIONS: readonly FilterOption<SupplierKind>[] = [
  { id: 'farmers', label: 'Poljoprivrednici' },
  { id: 'companies', label: 'Firme' },
]

const sumBy = <T,>(rows: T[], value: (row: T) => number) => rows.reduce((s, r) => s + value(r), 0)
/** Empty when 0, as in the old pivots. */
const cell = (n: number) => (Math.round(n * 100) === 0 ? '' : formatDecimal(n))

// ---- Otkupljene količine / Otkupna vrednost po proizvodjačima i vrstama voća ----

export type PivotMeasure = 'kg' | 'value'

export interface PivotRow {
  code: string
  name: string
  /** By fruit id. */
  cells: Record<number, number>
  total: number
}

const measureOf = (measure: PivotMeasure, d: SampleDelivery) => (measure === 'kg' ? d.net : amounts(d).total)

/** At the purchase point, or at all of them (null). */
const atPoint = (purchasePointId: number | null) => (d: SampleDelivery) =>
  purchasePointId === null || d.purchasePointId === purchasePointId

/** One row per supplier who delivered at the purchase point (null: at any), by name. */
export function pivotRows(purchasePointId: number | null, measure: PivotMeasure): PivotRow[] {
  const byCode = new Map<string, PivotRow>()
  for (const d of DELIVERIES.filter(atPoint(purchasePointId))) {
    const supplier = findSupplier(d.supplierCode)
    const row = byCode.get(d.supplierCode) ?? { code: d.supplierCode, name: supplier?.name ?? '', cells: {}, total: 0 }
    const value = measureOf(measure, d)
    row.cells[d.fruitId] = (row.cells[d.fruitId] ?? 0) + value
    row.total += value
    byCode.set(d.supplierCode, row)
  }
  return [...byCode.values()].sort((a, b) => a.name.localeCompare(b.name, 'sr-Latn'))
}

/** The fruits delivered at the purchase point (null: at any), by id. */
export function pivotFruits(purchasePointId: number | null) {
  const fruitIds = new Set(DELIVERIES.filter(atPoint(purchasePointId)).map((d) => d.fruitId))
  return FRUITS.filter((f) => fruitIds.has(f.id))
}

/** Supplier name, one column per fruit delivered at the point, then the row total. */
export function pivotColumns(purchasePointId: number, measure: PivotMeasure): GridColumn<PivotRow>[] {
  const fruits = pivotFruits(purchasePointId)
  return [
    { id: 'supplier', label: 'Ime i prezime', width: 190, value: (r) => r.name },
    ...fruits.map(
      (f): GridColumn<PivotRow> => ({
        id: `fruit${f.id}`,
        label: f.name,
        width: 125,
        value: (r) => cell(r.cells[f.id] ?? 0),
        sortValue: (r) => r.cells[f.id] ?? 0,
        align: 'right',
      }),
    ),
    {
      id: 'total',
      label: measure === 'kg' ? 'Ukupno kg' : 'Ukupno',
      width: 120,
      value: (r) => formatDecimal(r.total),
      sortValue: (r) => r.total,
      align: 'right',
    },
  ]
}

export function pivotTotals(columns: GridColumn<PivotRow>[]): GridTotals<PivotRow> {
  return {
    label: 'Ukupno za vrstu',
    values: (rows) => {
      const values: Record<string, string> = {}
      for (const c of columns) {
        if (c.id === 'supplier') continue
        const sum = sumBy(rows, (r) => (c.id === 'total' ? r.total : (r.cells[Number(c.id.slice(5))] ?? 0)))
        values[c.id] = formatDecimal(sum)
      }
      return values
    },
  }
}

// ---- Otkupljene količine po proizvodjačima i trenutnim cenama ----

export interface PriceRow {
  key: string
  supplierCode: string
  supplierName: string
  fruitId: number
  fruitName: string
  price: number
  quantity: number
}

/** One row per supplier, fruit and price, all time and all purchase points; by supplier name. */
export function priceRows(): PriceRow[] {
  const byKey = new Map<string, PriceRow>()
  for (const d of DELIVERIES) {
    const key = `${d.supplierCode}-${d.fruitId}-${d.price}`
    const row = byKey.get(key) ?? {
      key,
      supplierCode: d.supplierCode,
      supplierName: findSupplier(d.supplierCode)?.name ?? '',
      fruitId: d.fruitId,
      fruitName: fruitName(d.fruitId),
      price: d.price,
      quantity: 0,
    }
    row.quantity += d.net
    byKey.set(key, row)
  }
  return [...byKey.values()].sort(
    (a, b) => a.supplierName.localeCompare(b.supplierName, 'sr-Latn') || a.fruitId - b.fruitId || a.price - b.price,
  )
}

/** One collapsible group per supplier, headed `<NAME> (<code>)`, in the rows' order (by name). */
export const PRICE_GROUPS: GridGroups<PriceRow> = {
  key: (r) => r.supplierCode,
  label: ([r]) => `${r.supplierName} (${r.supplierCode})`,
}

export const PRICE_COLUMNS: GridColumn<PriceRow>[] = [
  { id: 'fruitId', label: 'Art.ID', width: 70, value: (r) => String(r.fruitId), sortValue: (r) => r.fruitId, align: 'right' },
  { id: 'fruit', label: 'Artikl', width: 220, value: (r) => r.fruitName },
  { id: 'price', label: 'Cena', width: 100, value: (r) => formatDecimal(r.price), sortValue: (r) => r.price, align: 'right' },
  { id: 'quantity', label: 'Kol', width: 110, value: (r) => formatDecimal(r.quantity), sortValue: (r) => r.quantity, align: 'right' },
]

// ---- Otkupljene količine u periodu ----

export interface PeriodRow {
  fruitId: number
  name: string
  gross: number
  net: number
  base: number
  vat: number
  total: number
}

export interface PeriodQuery {
  from: string
  to: string
  kind: SupplierKind
  purchasePointId: number
}

/** One row per fruit delivered in the period, at the point, by suppliers of that kind; by fruit id. */
export function periodRows({ from, to, kind, purchasePointId }: PeriodQuery): PeriodRow[] {
  const byFruit = new Map<number, PeriodRow>()
  for (const d of DELIVERIES) {
    if (d.purchasePointId !== purchasePointId || d.date < from || d.date > to) continue
    const company = (SUPPLIERS.find((s) => s.code === d.supplierCode)?.taxId ?? '') !== ''
    if (company !== (kind === 'companies')) continue
    const row = byFruit.get(d.fruitId) ?? {
      fruitId: d.fruitId,
      name: fruitName(d.fruitId),
      gross: 0,
      net: 0,
      base: 0,
      vat: 0,
      total: 0,
    }
    const a = amounts(d)
    row.gross += d.gross
    row.net += d.net
    row.base += a.base
    row.vat += a.vat
    row.total += a.total
    byFruit.set(d.fruitId, row)
  }
  return [...byFruit.values()].sort((a, b) => a.fruitId - b.fruitId)
}

const money = (id: keyof PeriodRow & string, label: string, value: (r: PeriodRow) => number): GridColumn<PeriodRow> => ({
  id,
  label,
  width: 140,
  value: (r) => formatDecimal(value(r)),
  sortValue: value,
  align: 'right',
})

export const PERIOD_COLUMNS: GridColumn<PeriodRow>[] = [
  { id: 'name', label: 'Naziv', value: (r) => r.name },
  money('gross', 'Bruto količina', (r) => r.gross),
  money('net', 'Neto količina', (r) => r.net),
  money('base', 'Osnovica', (r) => r.base),
  money('vat', 'PDV', (r) => r.vat),
  money('total', 'Ukupno', (r) => r.total),
]

// ---- Isplaćeni iznosi po proizvodjačima i vrstama isplate ----

export interface PaidRow {
  code: string
  name: string
  transfer: number
  goods: number
  cash: number
  priceDifference: number
  total: number
}

/** One row per supplier with payouts, all time, by name: the sum of each payout type. */
export function paidRows(): PaidRow[] {
  const byCode = new Map<string, PaidRow>()
  for (const p of PAYOUTS) {
    const row = byCode.get(p.supplierCode) ?? {
      code: p.supplierCode,
      name: findSupplier(p.supplierCode)?.name ?? '',
      transfer: 0,
      goods: 0,
      cash: 0,
      priceDifference: 0,
      total: 0,
    }
    if (p.kind === 'transfer') row.transfer += p.amount
    else if (p.kind === 'goods') row.goods += p.amount
    else if (p.kind === 'cash') row.cash += p.amount
    else row.priceDifference += p.amount
    row.total += p.amount
    byCode.set(p.supplierCode, row)
  }
  return [...byCode.values()].sort((a, b) => a.name.localeCompare(b.name, 'sr-Latn'))
}
