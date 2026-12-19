import { formatAmountInput, formatSignedAmountInput } from '../../utils/formatNumber'
import type { DispatchItem, DispatchNote } from './sampleData'

// The Unos otpremnice forms' values as typed: the note (left panel) and one
// item (right panel).

export interface NoteDraft {
  number: string
  customerName: string
  customerAddress: string
  taxId: string
  date: string
  driverName: string
  driverIdCard: string
  vehicle: string
  trailer: string
  loadingTemperature: string
  loadingPlace: string
  unloadingPlace: string
  note: string
}

export const newNoteDraft = (number: number, today: string): NoteDraft => ({
  number: String(number),
  customerName: '',
  customerAddress: '',
  taxId: '',
  date: today,
  driverName: '',
  driverIdCard: '',
  vehicle: '',
  trailer: '',
  loadingTemperature: '',
  loadingPlace: '',
  unloadingPlace: '',
  note: '',
})

export const toNoteDraft = (n: DispatchNote): NoteDraft => ({
  number: String(n.number),
  customerName: n.customerName,
  customerAddress: n.customerAddress,
  taxId: n.taxId,
  date: n.date,
  driverName: n.driverName,
  driverIdCard: n.driverIdCard,
  vehicle: n.vehicle,
  trailer: n.trailer,
  loadingTemperature: formatSignedAmountInput(String(n.loadingTemperature)),
  loadingPlace: n.loadingPlace,
  unloadingPlace: n.unloadingPlace,
  note: n.note,
})

export interface ItemDraft {
  articleId: string
  gross: string
  net: string
  boxes: string
}

export const EMPTY_ITEM: ItemDraft = { articleId: '', gross: '0.00', net: '0.00', boxes: '0' }

export const toItemDraft = (it: DispatchItem): ItemDraft => ({
  articleId: String(it.articleId),
  gross: formatAmountInput(String(it.gross)),
  net: formatAmountInput(String(it.net)),
  boxes: String(it.boxes),
})
