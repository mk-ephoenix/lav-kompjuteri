import { formatAmountInput } from '../../utils/formatNumber'
import type { ItemLine } from './ItemsGrid'
import { WORK_ORDER_TYPES, type WorkOrder } from './sampleData'

// The Radni nalog forms' values as typed: the order (left panel) and the
// item of the active item tab (Ambalaza / Rad / Ucinci).

export interface OrderDraft {
  number: string
  startDate: string
  endDate: string
  type: string
  description: string
}

export const newOrderDraft = (number: number, today: string): OrderDraft => ({
  number: String(number),
  startDate: today,
  endDate: today,
  type: WORK_ORDER_TYPES[0],
  description: '',
})

export const toOrderDraft = (o: WorkOrder): OrderDraft => ({
  number: String(o.number),
  startDate: o.startDate,
  endDate: o.endDate,
  type: o.type,
  description: o.description,
})

/** All three item tabs' fields; each tab shows its own. */
export interface ItemDraft {
  packagingId: string
  packagingQuantity: string
  workers: string
  hourlyRate: string
  hours: string
  totalHours: string
  fruitId: string
  outputQuantity: string
}

export const EMPTY_ITEM: ItemDraft = {
  packagingId: '',
  packagingQuantity: '',
  workers: '0.00',
  hourlyRate: '0.00',
  hours: '0.00',
  totalHours: '0.00',
  fruitId: '',
  outputQuantity: '',
}

const money = (n: number) => formatAmountInput(String(n))

export function toItemDraft(line: ItemLine): ItemDraft {
  if ('packagingId' in line) {
    return { ...EMPTY_ITEM, packagingId: String(line.packagingId), packagingQuantity: String(line.quantity) }
  }
  if ('fruitId' in line) {
    return { ...EMPTY_ITEM, fruitId: String(line.fruitId), outputQuantity: money(line.quantity) }
  }
  return {
    ...EMPTY_ITEM,
    workers: money(line.workers),
    hourlyRate: money(line.hourlyRate),
    hours: money(line.hours),
    totalHours: money(line.totalHours),
  }
}
