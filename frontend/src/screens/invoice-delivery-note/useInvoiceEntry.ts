import { useState } from 'react'
import type { Status } from '../../components/ScreenChrome'
import { toIsoDate } from '../../utils/formatDate'
import { SAMPLE_ARTICLES, type Invoice, type InvoiceItem } from './sampleData'

// State of the "Unos računa" tab, kept by the screen so it survives switching
// tabs and an invoice can be opened from "Pregled računa". UI preview: nothing
// is saved; Novi dok. and opening an invoice only change this state.

export interface InvoiceDraft {
  number: string
  customerName: string
  customerAddress: string
  taxId: string
  date: string
  turnoverDate: string
  dueDate: string
  idCardNumber: string
  unloadingPlace: string
  trailer: string
  loadingTemperature: string
  loadingPlace: string
  driver: string
  vehicle: string
  note: string
}

/** How "Cena iz fakture" of a text item is meant (the three radio buttons). */
export type PriceMode = 'net' | 'sale' | 'total'

export interface ItemDraft {
  articleCode: string
  text: string
  quantity: string
  /** "Cena iz fakture" (text item). */
  invoicePrice: string
  discount: string
  unit: string
  /** "Procenat poreza" (text item). */
  taxPercent: string
  priceMode: PriceMode
}

/** Article item ("Šifra") or text item ("Tekstualna stavka"). */
export type ItemMode = 'article' | 'text'

// TODO: the default loading place comes from settings; the old app showed "Loznica".
const DEFAULT_LOADING_PLACE = 'Loznica'

function emptyDraft(today: string): InvoiceDraft {
  return {
    number: '0',
    customerName: '',
    customerAddress: '',
    taxId: '',
    date: today,
    turnoverDate: today,
    dueDate: today,
    idCardNumber: '',
    unloadingPlace: '',
    trailer: '',
    loadingTemperature: '',
    loadingPlace: DEFAULT_LOADING_PLACE,
    driver: '',
    vehicle: '',
    note: '',
  }
}

export const draftFrom = (inv: Invoice): InvoiceDraft => ({
  number: String(inv.number),
  customerName: inv.customerName,
  customerAddress: inv.customerAddress,
  taxId: inv.taxId,
  date: inv.date,
  turnoverDate: inv.turnoverDate,
  dueDate: inv.dueDate,
  idCardNumber: inv.idCardNumber,
  unloadingPlace: inv.unloadingPlace,
  trailer: inv.trailer,
  loadingTemperature: inv.loadingTemperature,
  loadingPlace: inv.loadingPlace,
  driver: inv.driver,
  vehicle: inv.vehicle,
  note: inv.note,
})

export const EMPTY_ITEM: ItemDraft = {
  articleCode: '',
  text: '',
  quantity: '0.00',
  invoicePrice: '0.00',
  discount: '0.00',
  unit: 'kg',
  taxPercent: '10.00',
  priceMode: 'net',
}

const itemDraftFrom = (it: InvoiceItem): ItemDraft => ({
  articleCode: it.articleCode,
  text: it.articleCode === '' ? it.articleName : '',
  quantity: it.quantity.toFixed(2),
  invoicePrice: it.price.toFixed(2),
  discount: it.discount.toFixed(2),
  unit: it.unit,
  taxPercent: it.vatRate.toFixed(2),
  priceMode: 'net',
})

export function useInvoiceEntry() {
  const [today] = useState(() => toIsoDate(new Date()))
  const [draft, setDraft] = useState<InvoiceDraft>(() => emptyDraft(today))
  const [items, setItems] = useState<InvoiceItem[]>([])
  const [mode, setMode] = useState<ItemMode>('article')
  const [item, setItem] = useState<ItemDraft>(EMPTY_ITEM)
  const [itemKey, setItemKey] = useState<string | null>(null)
  const [status, setStatus] = useState<Status | null>(null)

  const article = SAMPLE_ARTICLES.find((a) => a.code === item.articleCode.trim()) ?? null

  /** "Novi dok.": an empty invoice. */
  const startNew = () => {
    setDraft(emptyDraft(today))
    setItems([])
    setItem(EMPTY_ITEM)
    setItemKey(null)
    setStatus(null)
  }

  /** Double-click in "Pregled računa": the invoice goes into the form. */
  const open = (inv: Invoice) => {
    setDraft(draftFrom(inv))
    setItems(inv.items)
    setItem(EMPTY_ITEM)
    setItemKey(null)
    setStatus(null)
  }

  /** A row of the items grid goes into the item editor, in its own mode. */
  const selectItem = (it: InvoiceItem) => {
    setItemKey(String(it.id))
    setItem(itemDraftFrom(it))
    setMode(it.articleCode === '' ? 'text' : 'article')
    setStatus(null)
  }

  return { draft, setDraft, items, mode, setMode, item, setItem, article, itemKey, selectItem, status, setStatus, startNew, open }
}

export type InvoiceEntry = ReturnType<typeof useInvoiceEntry>
