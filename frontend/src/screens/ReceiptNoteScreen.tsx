import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { listSettings } from '../api/app'
import { listFruits } from '../api/fruits'
import { listPackaging } from '../api/packaging'
import { listPurchasePoints } from '../api/purchasePoints'
import {
  createReceiptNote,
  createReceiptNoteItem,
  dailyReceiptReport,
  deleteReceiptNote,
  deleteReceiptNoteItem,
  getSupplierBalance,
  listReceiptNoteItems,
  listReceiptNotes,
  nextReceiptNoteNumber,
  updateReceiptNote,
  updateReceiptNoteItem,
} from '../api/receiptNotes'
import { listSuppliers } from '../api/suppliers'
import { CompanyReport } from '../components/CompanyReport'
import { DataGrid, type GridColumn } from '../components/DataGrid'
import { LookupButton } from '../components/FormFields'
import { LookupDialog } from '../components/LookupDialog'
import { PalletLabel } from '../components/PalletLabel'
import { ReceiptNotePrintout } from '../components/ReceiptNotePrintout'
import {
  ActionButton,
  PrintedList,
  ScreenFooter,
  ScreenGrid,
  ScreenHeader,
  StatusLine,
  ToolbarButton,
  type PrintColumn,
  type Status,
} from '../components/ScreenChrome'
import { DateField } from '../components/DateField'
import { ScreenTabs, type ScreenTab } from '../components/ScreenTabs'
import { BackArrowIcon } from '../components/TileIcons'
import { usePrintJob } from '../hooks/usePrintJob'
import { errorMessage, useRecordList } from '../hooks/useRecordList'
import type { Setting } from '../types/app'
import type { Packaging } from '../types/packaging'
import type { PurchasePoint } from '../types/purchasePoint'
import type { Fruit } from '../types/fruit'
import type { ReceiptNote, ReceiptNoteItem } from '../types/receiptNote'
import type { Supplier } from '../types/supplier'
import { formatGridDate, formatPrintDate, toIsoDate } from '../utils/formatDate'
import { formatDecimal, parseDecimal } from '../utils/formatNumber'
import { amountInputHandlers } from '../utils/amountInput'
import { netWeight, PAYMENT_TYPES, type PaymentType } from '../utils/receiptAmounts'
import './ReceiptNoteScreen.css'

// Spec: docs/screens/receipt-note/DESCRIPTION.md and the screenshots next to it.
// Two tabs: "Unos podataka" (a note's header on the left, its items on the
// right) and "Listanje prijemnih listova" (notes and their items).

type Tab = 'entry' | 'list'
const TABS: readonly ScreenTab<Tab>[] = [
  { id: 'entry', label: 'Unos podataka' },
  { id: 'list', label: 'Listanje prijemnih listova' },
]

/** The note header form (left panel of "Unos podataka"). */
interface HeaderDraft {
  purchasePointId: number
  number: string
  /** "YYYY-MM-DD" */
  date: string
  supplierCode: string
  paymentDays: string
  paymentType: PaymentType
  note: string
}

/** The item form (right panel); numbers stay text while typing. */
interface ItemDraft {
  fruitId: number
  packagingId: number
  weight: string
  price: string
  gross: string
  net: string
  newReceived: string
  newIssued: string
  oldReceived: string
  oldIssued: string
}

const EMPTY_ITEM: ItemDraft = {
  fruitId: 0,
  packagingId: 0,
  weight: '0.00',
  price: '0.00',
  gross: '0.00',
  net: '0.00',
  newReceived: '0',
  newIssued: '0',
  oldReceived: '0',
  oldIssued: '0',
}

const itemDraftFrom = (it: ReceiptNoteItem): ItemDraft => ({
  fruitId: it.fruitId,
  packagingId: it.packagingId,
  weight: it.packagingWeight.toFixed(2),
  price: it.price.toFixed(2),
  gross: it.gross.toFixed(2),
  net: it.net.toFixed(2),
  newReceived: String(it.newReceived),
  newIssued: String(it.newIssued),
  oldReceived: String(it.oldReceived),
  oldIssued: String(it.oldIssued),
})

const parseCount = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text.trim()) : null)

const headerFrom = (n: ReceiptNote): HeaderDraft => ({
  purchasePointId: n.purchasePointId,
  number: n.number,
  date: n.date,
  supplierCode: n.supplierCode,
  paymentDays: String(n.paymentDays),
  paymentType: (PAYMENT_TYPES.some((t) => t.id === n.paymentType) ? n.paymentType : 'transfer') as PaymentType,
  note: n.note,
})

/** `Rok isplate` of a new note when the setting (Podešavanje, `payment.days`) is missing or not a whole number. */
const DEFAULT_PAYMENT_DAYS = '60'

/** The `Rok isplate` setting, or the default. */
const paymentDaysSetting = (settings: readonly Setting[]) => {
  const value = settings.find((s) => s.key === 'payment.days')?.value.trim() ?? ''
  return /^\d+$/.test(value) ? String(Number(value)) : DEFAULT_PAYMENT_DAYS
}

const freshHeader = (purchasePointId: number, paymentDays = DEFAULT_PAYMENT_DAYS): HeaderDraft => ({
  purchasePointId,
  number: '',
  date: toIsoDate(new Date()),
  supplierCode: '',
  paymentDays,
  paymentType: 'transfer',
  note: '',
})

const supplierLabel = (n: ReceiptNote) => `(${n.supplierCode}) ${n.supplierName}`
const noteKey = (n: ReceiptNote) => String(n.id)
const itemKey = (it: ReceiptNoteItem) => String(it.id)
const supplierKey = (s: Supplier) => s.code
const num = (n: number) => formatDecimal(n)

const NOTE_COLUMNS: GridColumn<ReceiptNote>[] = [
  // The label wraps to two lines ("Broj" / "Prijemnice"); the width fits
  // "Prijemnice" plus the 🔍 and the sort mark.
  { id: 'number', label: 'Broj Prijemnice', width: 115, align: 'right', value: (n) => n.number },
  { id: 'date', label: 'Datum', width: 90, align: 'right', value: (n) => formatGridDate(n.date), sortValue: (n) => Date.parse(n.date) },
  { id: 'supplier', label: 'Dobavljac', value: supplierLabel },
]

// The lookup next to "Broj dokumenta": the same columns, but Dobavljac gets a
// width so the dialog is only as wide as its columns.
const NOTE_LOOKUP_COLUMNS: GridColumn<ReceiptNote>[] = NOTE_COLUMNS.map((c) => (c.id === 'supplier' ? { ...c, width: 240 } : c))

const count = (id: keyof ReceiptNoteItem, label: string, width: number): GridColumn<ReceiptNoteItem> => ({
  id,
  label,
  width,
  align: 'right',
  value: (it) => String(it[id]),
  sortValue: (it) => Number(it[id]),
})

const amount = (id: keyof ReceiptNoteItem, label: string, width: number): GridColumn<ReceiptNoteItem> => ({
  id,
  label,
  width,
  align: 'right',
  value: (it) => num(Number(it[id])),
  sortValue: (it) => Number(it[id]),
})

/** Items of the note open in "Unos podataka". */
const ENTRY_ITEM_COLUMNS: GridColumn<ReceiptNoteItem>[] = [
  { id: 'fruitName', label: 'Artikl', value: (it) => it.fruitName },
  amount('gross', 'Bruto', 76),
  amount('net', 'Neto', 76),
  amount('price', 'Cena', 84),
  { id: 'packagingName', label: 'Ambalaza', width: 140, value: (it) => it.packagingName },
  count('newReceived', 'Prim. novih', 80),
  count('newIssued', 'Izdato novih', 80),
  count('oldReceived', 'Prim. starih', 80),
  count('oldIssued', 'Izdato starih', 80),
]

/** Items of the note selected in "Listanje prijemnih listova". */
const listItemColumns = (date: string): GridColumn<ReceiptNoteItem>[] => [
  { id: 'date', label: 'Datum', width: 90, align: 'right', value: () => formatGridDate(date) },
  { id: 'fruitName', label: 'Naziv', value: (it) => it.fruitName },
  amount('price', 'Cena', 70),
  amount('gross', 'Bruto', 70),
  amount('net', 'Neto', 70),
  { id: 'packagingName', label: 'Ambalaza', width: 124, value: (it) => it.packagingName },
  count('newReceived', 'Primljeno novih', 95),
  count('newIssued', 'Izdato novih', 80),
  count('oldReceived', 'Primljeno starih', 95),
  count('oldIssued', 'Izdato starih', 80),
]

const SUPPLIER_LOOKUP_COLUMNS: GridColumn<Supplier>[] = [
  { id: 'code', label: 'Šifra', width: 70, value: (s) => s.code },
  { id: 'name', label: 'Ime i prezime', width: 220, value: (s) => s.name },
  { id: 'address', label: 'Adresa', width: 160, value: (s) => s.address },
  { id: 'city', label: 'Mesto', width: 120, value: (s) => s.city },
]

const printList = <T,>(title: string, columns: GridColumn<T>[], rows: T[], getKey: (row: T) => string) => {
  const printColumns: PrintColumn<T>[] = columns.map((c) => ({
    label: c.label,
    value: c.value,
    numeric: c.align === 'right',
  }))
  return <PrintedList title={title} columns={printColumns} rows={rows} getKey={getKey} />
}

interface Lists {
  purchasePoints: PurchasePoint[]
  suppliers: Supplier[]
  fruits: Fruit[]
  packaging: Packaging[]
}

interface ReceiptNoteScreenProps {
  onBack: () => void
}

export function ReceiptNoteScreen({ onBack }: ReceiptNoteScreenProps) {
  const [tab, setTab] = useState<Tab>('entry')
  const [lists, setLists] = useState<Lists>({ purchasePoints: [], suppliers: [], fruits: [], packaging: [] })
  const [notes, setNotes] = useState<ReceiptNote[]>([])
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [printJob, print] = usePrintJob<ReactNode>()
  const [lookup, setLookup] = useState<'supplier' | 'note' | null>(null)

  // ---- "Unos podataka": the note header ----
  // The note being edited; null while a new one is being entered (items locked).
  const [openNote, setOpenNote] = useState<ReceiptNote | null>(null)
  const [header, setHeader] = useState<HeaderDraft>(freshHeader(0))
  // "Rok isplate" for new notes, from the settings once loaded.
  const [paymentDays, setPaymentDays] = useState(DEFAULT_PAYMENT_DAYS)
  const [headerBusy, setHeaderBusy] = useState(false)
  const [headerStatus, setHeaderStatus] = useState<Status | null>(null)
  // Bumped by "Novi prijemni list" to propose a fresh number again.
  const [proposal, setProposal] = useState(0)

  // ---- "Listanje prijemnih listova" ----
  const [filterPointId, setFilterPointId] = useState(0)
  const [listNoteId, setListNoteId] = useState<number | null>(null)
  // Items of the selected note, tagged with the note and the reload they belong to.
  const [loadedItems, setLoadedItems] = useState<{ noteId: number; version: number; items: ReceiptNoteItem[] } | null>(null)
  // Bumped when items change in "Unos podataka" or the tab is opened, so the listing reloads them.
  const [itemsVersion, setItemsVersion] = useState(0)
  const [listItemId, setListItemId] = useState<number | null>(null)
  const [listBusy, setListBusy] = useState(false)
  const [listStatus, setListStatus] = useState<Status | null>(null)

  const supplierRef = useRef<HTMLInputElement>(null)
  const ids = { point: useId(), number: useId(), date: useId(), supplier: useId(), days: useId(), note: useId(), filter: useId() }
  const itemIds = {
    fruit: useId(),
    packaging: useId(),
    weight: useId(),
    price: useId(),
    gross: useId(),
    net: useId(),
    newReceived: useId(),
    newIssued: useId(),
    oldReceived: useId(),
    oldIssued: useId(),
  }

  useEffect(() => {
    let cancelled = false
    Promise.all([
      listPurchasePoints(),
      listSuppliers(),
      listFruits(),
      listPackaging(),
      listReceiptNotes(),
      listSettings(),
    ]).then(
      ([purchasePoints, suppliers, fruits, packaging, all, settings]) => {
        if (cancelled) return
        setLists({ purchasePoints, suppliers, fruits, packaging })
        setNotes(all)
        const days = paymentDaysSetting(settings)
        setPaymentDays(days)
        // Start on the first purchase point, as the old screen starts on "Subotica".
        setHeader((h) =>
          h.purchasePointId === 0 ? { ...h, purchasePointId: purchasePoints[0]?.id ?? 0, paymentDays: days } : h,
        )
        setLoadState('ready')
      },
      () => {
        if (!cancelled) setLoadState('error')
      },
    )
    return () => {
      cancelled = true
    }
  }, [loadAttempt])

  const ready = loadState === 'ready'
  const newNote = openNote === null

  // A new note gets the next free number (editable); "/<purchase point>" is typed by hand.
  useEffect(() => {
    if (!ready || !newNote) return
    let cancelled = false
    nextReceiptNoteNumber().then(
      (number) => {
        if (!cancelled) setHeader((h) => ({ ...h, number }))
      },
      (err: unknown) => {
        if (!cancelled) setHeaderStatus({ kind: 'error', text: errorMessage(err, 'Broj dokumenta nije predložen.') })
      },
    )
    return () => {
      cancelled = true
    }
  }, [ready, newNote, proposal])

  // ---- "Unos podataka": the items of the open note ----
  const openNoteId = openNote?.id ?? null
  const loadItems = useCallback(
    () => (openNoteId === null ? Promise.resolve<ReceiptNoteItem[]>([]) : listReceiptNoteItems(openNoteId)),
    [openNoteId],
  )
  const items = useRecordList<ReceiptNoteItem, ItemDraft>({
    load: loadItems,
    getKey: itemKey,
    emptyDraft: EMPTY_ITEM,
    toDraft: itemDraftFrom,
    fromDraft: (d, editing) => {
      // Same rules and texts as the Go side (backend/receipt_notes.go), checked here first.
      if (openNoteId === null) return 'Prijemni list ne postoji.'
      if (d.fruitId === 0) return 'Izaberite vrstu voća.'
      if (d.packagingId === 0) return 'Izaberite ambalažu.'
      const values: Record<'weight' | 'price' | 'gross' | 'net', number> = { weight: 0, price: 0, gross: 0, net: 0 }
      for (const [key, label] of [
        ['weight', 'Tezina'],
        ['price', 'Cena'],
        ['gross', 'Bruto'],
        ['net', 'Neto'],
      ] as const) {
        const value = parseDecimal(d[key])
        if (value === null || value < 0) return `${label} mora biti broj veći ili jednak nuli.`
        values[key] = value
      }
      const counts = [d.newReceived, d.newIssued, d.oldReceived, d.oldIssued].map(parseCount)
      if (counts.some((c) => c === null)) return 'Broj ambalaže mora biti ceo broj veći ili jednak nuli.'
      const [newReceived, newIssued, oldReceived, oldIssued] = counts as number[]
      return {
        id: editing?.id ?? 0,
        receiptNoteId: openNoteId,
        fruitId: d.fruitId,
        fruitName: '',
        packagingId: d.packagingId,
        packagingName: '',
        packagingWeight: values.weight,
        price: values.price,
        gross: values.gross,
        net: values.net,
        vatRate: 0,
        newReceived,
        newIssued,
        oldReceived,
        oldIssued,
      }
    },
    create: createReceiptNoteItem,
    update: updateReceiptNoteItem,
    remove: (it) => deleteReceiptNoteItem(it.id),
    messages: {
      saved: 'Stavka je sačuvana.',
      deleted: 'Stavka je obrisana.',
      selectFirst: 'Izaberite stavku u tabeli.',
      confirmDelete: (it) => `Obrisati stavku ${it.fruitName} ${num(it.net)} kg?`,
    },
    onSaved: () => setItemsVersion((v) => v + 1),
    onDeleted: () => setItemsVersion((v) => v + 1),
  })
  const { draft: item, setDraft: setItem } = items

  /** Changing Bruto, Tezina or the crates received recomputes Neto; Neto itself can still be typed over. */
  const changeItem = (patch: Partial<ItemDraft>) =>
    setItem((d) => {
      const next = { ...d, ...patch }
      if (!('net' in patch) && ['gross', 'weight', 'newReceived', 'oldReceived', 'packagingId'].some((k) => k in patch)) {
        const gross = parseDecimal(next.gross)
        const grams = parseDecimal(next.weight)
        const crates = (parseCount(next.newReceived) ?? 0) + (parseCount(next.oldReceived) ?? 0)
        if (gross !== null && grams !== null) next.net = netWeight(gross, grams, crates).toFixed(2)
      }
      return next
    })

  // Picking a fruit fills in its defaults from the Voće screen: Cena (when not
  // 0) and Ambalaža with its Tezina (when the fruit has one). They can still be
  // changed per item.
  // The list comes ordered by ID; the dropdown is alphabetical.
  const fruitOptions = [...lists.fruits].sort((a, b) => a.name.localeCompare(b.name, 'sr-Latn'))

  const selectFruit = (fruitId: number) => {
    const fruit = lists.fruits.find((f) => f.id === fruitId)
    const patch: Partial<ItemDraft> = { fruitId }
    if (fruit && fruit.price > 0) patch.price = fruit.price.toFixed(2)
    const pack = fruit && fruit.packagingId !== 0 ? lists.packaging.find((p) => p.id === fruit.packagingId) : undefined
    if (pack) {
      patch.packagingId = pack.id
      patch.weight = pack.weight.toFixed(2)
    }
    changeItem(patch)
  }

  const selectPackaging = (packagingId: number) => {
    // The crate weight ("Tezina", grams) comes from the packaging; it can be changed per item.
    const weight = lists.packaging.find((p) => p.id === packagingId)?.weight ?? 0
    changeItem({ packagingId, weight: weight.toFixed(2) })
  }

  // ---- Header actions ----
  const supplier = lists.suppliers.find((s) => s.code === header.supplierCode.trim()) ?? null

  const openExisting = (n: ReceiptNote) => {
    setOpenNote(n)
    setHeader(headerFrom(n))
    setHeaderStatus(null)
    items.startNew()
    setTab('entry')
  }

  const startNewNote = () => {
    setOpenNote(null)
    setHeader((h) => ({ ...freshHeader(h.purchasePointId, paymentDays) }))
    setHeaderStatus(null)
    items.startNew()
    setProposal((n) => n + 1)
    supplierRef.current?.focus()
  }

  /** Enter in "Broj dokumenta": opens the note with that number, if there is one. */
  const openByNumber = () => {
    const found = notes.find((n) => n.number === header.number.trim())
    if (found) openExisting(found)
    else if (!newNote) setHeaderStatus({ kind: 'error', text: `Prijemni list sa brojem ${header.number.trim()} ne postoji.` })
  }

  /** "Kreiraj prijemni list": creates the note (unlocking its items) or saves the open note's header. */
  const saveHeader = async () => {
    if (headerBusy || !ready) return
    const paymentDays = parseCount(header.paymentDays)
    if (paymentDays === null) {
      setHeaderStatus({ kind: 'error', text: 'Rok isplate mora biti ceo broj veći ili jednak nuli.' })
      return
    }
    const note: ReceiptNote = {
      id: openNote?.id ?? 0,
      number: header.number.trim(),
      purchasePointId: header.purchasePointId,
      purchasePointName: '',
      date: header.date,
      supplierCode: header.supplierCode.trim(),
      supplierName: '',
      paymentDays,
      paymentType: header.paymentType,
      note: header.note.trim(),
    }
    setHeaderBusy(true)
    try {
      const saved = openNote ? await updateReceiptNote(note) : await createReceiptNote(note)
      setNotes((list) => (openNote ? list.map((n) => (n.id === saved.id ? saved : n)) : [saved, ...list]))
      setOpenNote(saved)
      setHeader(headerFrom(saved))
      setHeaderStatus({ kind: 'info', text: 'Prijemni list je sačuvan.' })
    } catch (err) {
      setHeaderStatus({ kind: 'error', text: errorMessage(err, 'Čuvanje nije uspelo.') })
    } finally {
      setHeaderBusy(false)
    }
  }

  // ---- "Listanje prijemnih listova" ----
  const shownNotes = filterPointId === 0 ? [] : notes.filter((n) => n.purchasePointId === filterPointId)
  const listNote = notes.find((n) => n.id === listNoteId) ?? null
  const listItemsLoaded = loadedItems !== null && loadedItems.noteId === listNoteId && loadedItems.version === itemsVersion
  const listItems = listItemsLoaded ? loadedItems.items : []

  const selectListNote = (id: number | null) => {
    setListNoteId(id)
    setListItemId(null)
    setListStatus(null)
  }

  useEffect(() => {
    if (listNoteId === null || tab !== 'list') return
    let cancelled = false
    listReceiptNoteItems(listNoteId).then(
      (list) => {
        if (!cancelled) setLoadedItems({ noteId: listNoteId, version: itemsVersion, items: list })
      },
      (err: unknown) => {
        if (!cancelled) setListStatus({ kind: 'error', text: errorMessage(err, 'Stavke nisu učitane.') })
      },
    )
    return () => {
      cancelled = true
    }
  }, [listNoteId, tab, itemsVersion])

  const deleteListNote = async () => {
    if (listBusy) return
    if (!listNote) {
      setListStatus({ kind: 'error', text: 'Izaberite prijemni list u tabeli.' })
      return
    }
    if (!window.confirm(`Obrisati prijemni list ${listNote.number} ${listNote.supplierName}?`)) return
    setListBusy(true)
    try {
      await deleteReceiptNote(listNote.id)
      setNotes((list) => list.filter((n) => n.id !== listNote.id))
      if (openNote?.id === listNote.id) startNewNote()
      selectListNote(null)
      setListStatus({ kind: 'info', text: 'Prijemni list je obrisan.' })
    } catch (err) {
      setListStatus({ kind: 'error', text: errorMessage(err, 'Brisanje nije uspelo.') })
    } finally {
      setListBusy(false)
    }
  }

  // ---- Printing: acts on the open note (Unos) or the selected one (Listanje) ----
  const activeNote = tab === 'entry' ? openNote : listNote
  const activeItems = tab === 'entry' ? items.items : listItems
  // Item printouts wait until the active note's items have loaded.
  const itemsReady = tab === 'entry' ? items.ready : listNoteId === null || listItemsLoaded
  const activeItem = tab === 'entry' ? items.current : (listItems.find((it) => it.id === listItemId) ?? null)
  const reportDate = tab === 'entry' ? header.date : (listNote?.date ?? '')
  const setStatus = (status: Status) => (tab === 'entry' ? items.setStatus(status) : setListStatus(status))

  const printDaily = async () => {
    try {
      const rows = await dailyReceiptReport(reportDate)
      // Rounded like the Go side, so the totals match the rows they add up.
      const sum = (pick: (r: (typeof rows)[number]) => number) =>
        num(rows.reduce((s, r) => Math.round((s + pick(r)) * 100) / 100, 0))
      print(
        <CompanyReport
          title="Finansijski izveštaj zaduženja za dan:"
          subtitle={formatPrintDate(reportDate)}
          columns={[
            { id: 'number', label: 'Broj', width: 9, numeric: true, value: (r) => r.number },
            { id: 'date', label: 'Datum', width: 11, value: (r) => formatGridDate(r.date) },
            { id: 'base', label: 'Osnovica', width: 18, numeric: true, value: (r) => num(r.base) },
            { id: 'rate', label: 'Stopa', width: 7, value: (r) => `${r.vatRate} %` },
            { id: 'vat', label: 'Pdv', width: 18, numeric: true, value: (r) => num(r.vat) },
            { id: 'total', label: 'Ukupno', width: 18, numeric: true, value: (r) => num(r.total) },
          ]}
          rows={rows}
          getKey={(r) => String(r.id)}
          totals={{ base: sum((r) => r.base), vat: sum((r) => r.vat), total: sum((r) => r.total) }}
          signature="dokument obradio"
          // Override (docs/screens/receipt-note): the old report has no end row.
          endRow={false}
        />,
      )
    } catch (err) {
      setStatus({ kind: 'error', text: errorMessage(err, 'Štampa nije uspela.') })
    }
  }

  const printReceipt = async () => {
    if (!activeNote) return
    const s = lists.suppliers.find((x) => x.code === activeNote.supplierCode)
    try {
      const balance = await getSupplierBalance(activeNote.supplierCode)
      print(
        <ReceiptNotePrintout
          data={{
            number: activeNote.number,
            date: activeNote.date,
            purchasePointName: activeNote.purchasePointName,
            paymentDays: activeNote.paymentDays,
            paymentType: activeNote.paymentType,
            note: activeNote.note,
            supplier: {
              code: activeNote.supplierCode,
              name: activeNote.supplierName,
              address: s?.address ?? '',
              city: s?.city ?? '',
              taxId: s?.taxId ?? '',
              bankAccount: s?.bankAccount ?? '',
            },
            items: activeItems,
            balance,
          }}
        />,
      )
    } catch (err) {
      setStatus({ kind: 'error', text: errorMessage(err, 'Štampa nije uspela.') })
    }
  }

  const printLabel = () => {
    if (!activeNote || !activeItem) return
    print(
      <PalletLabel
        data={{
          number: activeNote.number,
          date: activeNote.date,
          fruitName: activeItem.fruitName,
          net: activeItem.net,
          crates: activeItem.newIssued,
          printedAt: new Date(),
        }}
      />,
    )
  }

  const pointOptions = lists.purchasePoints.map((p) => (
    <option key={p.id} value={p.id}>
      {p.name}
    </option>
  ))
  const itemsLocked = newNote || items.busy || !items.ready
  const lookupNotes = supplier ? notes.filter((n) => n.supplierCode === supplier.code) : notes
  const closeLookup = useCallback(() => setLookup(null), [])

  return (
    <div className="screen receipt-note">
      <ScreenHeader icon="🧺" title="Prijemni list">
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon="🖨️" label="Štampaj spisak" disabled={!ready || reportDate === ''} onClick={printDaily} />
          <ToolbarButton icon="🧾" label="Štampaj prijemni list" disabled={!activeNote || !itemsReady} onClick={printReceipt} />
          <ToolbarButton icon="🏷️" label="Štampaj IP" disabled={!activeNote || !activeItem || !itemsReady} onClick={printLabel} />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>

      <ScreenTabs
        label="Prijemni list"
        tabs={TABS}
        value={tab}
        onChange={(t) => {
          setTab(t)
          // Opening the listing reloads the items changed in "Unos podataka".
          if (t === 'list') setItemsVersion((v) => v + 1)
        }}
      />

      <main className="screen__main receipt-note__main">
        {loadState === 'loading' && <p className="screen__grid-state">Učitavanje…</p>}
        {loadState === 'error' && (
          <div className="screen__grid-state" role="alert">
            <p>Prijemni listovi nisu učitani.</p>
            <button type="button" onClick={() => (setLoadState('loading'), setLoadAttempt((n) => n + 1))}>
              Pokušaj ponovo
            </button>
          </div>
        )}

        {ready && tab === 'entry' && (
          <div className="receipt-note__entry" role="tabpanel" aria-label="Unos podataka">
            {/* ---- Left: the note header ---- */}
            <form
              className="receipt-note__header"
              aria-label="Prijemni list"
              onSubmit={(e) => {
                e.preventDefault()
                void saveHeader()
              }}
            >
              <button type="button" className="receipt-note__new-note" onClick={startNewNote} disabled={headerBusy}>
                <span className="receipt-note__new-note-icon" aria-hidden="true">
                  📄
                </span>
                Novi prijemni list
              </button>
              <div className="receipt-note__row">
                <label htmlFor={ids.point}>Otkupno mesto</label>
                <select
                  id={ids.point}
                  value={header.purchasePointId}
                  onChange={(e) => setHeader((h) => ({ ...h, purchasePointId: Number(e.target.value) }))}
                >
                  {header.purchasePointId === 0 && <option value={0} />}
                  {pointOptions}
                </select>
              </div>
              <div className="receipt-note__row receipt-note__row--number">
                <label htmlFor={ids.number}>Broj dokumenta</label>
                <input
                  id={ids.number}
                  value={header.number}
                  maxLength={20}
                  autoComplete="off"
                  onChange={(e) => setHeader((h) => ({ ...h, number: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') return
                    e.preventDefault()
                    openByNumber()
                  }}
                />
                <LookupButton label="Izaberi prijemni list" onClick={() => setLookup('note')} />
              </div>
              <div className="receipt-note__row">
                <label htmlFor={ids.date}>Datum</label>
                <DateField id={ids.date} value={header.date} onChange={(date) => setHeader((h) => ({ ...h, date }))} />
              </div>
              <div className="receipt-note__row">
                <label htmlFor={ids.supplier}>Sifra dobavljaca</label>
                <input
                  id={ids.supplier}
                  ref={supplierRef}
                  className="receipt-note__code"
                  value={header.supplierCode}
                  inputMode="numeric"
                  maxLength={10}
                  autoComplete="off"
                  onChange={(e) => setHeader((h) => ({ ...h, supplierCode: e.target.value }))}
                />
                <LookupButton label="Izaberi dobavljača" onClick={() => setLookup('supplier')} />
              </div>
              <div className="receipt-note__supplier" aria-live="polite">
                {supplier ? (
                  <>
                    <strong>{supplier.name}</strong>
                    {supplier.address && <span>{supplier.address}</span>}
                    {supplier.city && <span>{supplier.city}</span>}
                    {supplier.registrationNumber && <span>Matični broj: {supplier.registrationNumber}</span>}
                  </>
                ) : (
                  header.supplierCode.trim() !== '' && <span className="receipt-note__unknown">Nema dobavljača sa tom šifrom.</span>
                )}
              </div>
              <div className="receipt-note__row">
                <label htmlFor={ids.days}>Rok isplate u danima</label>
                <input
                  id={ids.days}
                  className="receipt-note__days"
                  value={header.paymentDays}
                  inputMode="numeric"
                  maxLength={4}
                  autoComplete="off"
                  onChange={(e) => setHeader((h) => ({ ...h, paymentDays: e.target.value }))}
                />
              </div>
              <fieldset className="receipt-note__payment">
                <legend>Tip isplate</legend>
                {PAYMENT_TYPES.map((t) => (
                  <label key={t.id}>
                    <input
                      type="radio"
                      name="payment-type"
                      checked={header.paymentType === t.id}
                      onChange={() => setHeader((h) => ({ ...h, paymentType: t.id }))}
                    />
                    {t.label}
                  </label>
                ))}
              </fieldset>
              <label htmlFor={ids.note} className="receipt-note__note-label">
                Napomena
              </label>
              <textarea
                id={ids.note}
                value={header.note}
                maxLength={200}
                onChange={(e) => setHeader((h) => ({ ...h, note: e.target.value }))}
              />
              <button type="submit" className="receipt-note__create" disabled={headerBusy}>
                <span aria-hidden="true">✔</span>
                <span>
                  <u>K</u>reiraj prijemni list
                </span>
              </button>
              <StatusLine status={headerStatus} />
            </form>

            {/* ---- Right: the items ---- */}
            <section className="receipt-note__items" aria-label="Stavke">
              <form
                className="receipt-note__item-form"
                aria-label="Stavka"
                onSubmit={items.save}
              >
                <fieldset disabled={itemsLocked}>
                  <legend className="visually-hidden">Stavka</legend>
                  <label htmlFor={itemIds.fruit}>Vrsta voća</label>
                  <select
                    id={itemIds.fruit}
                    className="receipt-note__fruit"
                    value={item.fruitId}
                    onChange={(e) => selectFruit(Number(e.target.value))}
                  >
                    <option value={0} />
                    {fruitOptions.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                  <label htmlFor={itemIds.packaging}>Ambalaža</label>
                  <select
                    id={itemIds.packaging}
                    className="receipt-note__packaging"
                    value={item.packagingId}
                    onChange={(e) => selectPackaging(Number(e.target.value))}
                  >
                    <option value={0} />
                    {lists.packaging.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <label htmlFor={itemIds.weight}>Tezina</label>
                  <span className="receipt-note__unit">
                    <input
                      id={itemIds.weight}
                      className="receipt-note__num receipt-note__highlight"
                      value={item.weight}
                      inputMode="decimal"
                      maxLength={10}
                      autoComplete="off"
                      onChange={(e) => changeItem({ weight: e.target.value })}
                    />
                    grama
                  </span>

                  <label htmlFor={itemIds.price}>Cena</label>
                  <input
                    id={itemIds.price}
                    className="receipt-note__num"
                    value={item.price}
                    inputMode="decimal"
                    maxLength={12}
                    autoComplete="off"
                    onChange={(e) => changeItem({ price: e.target.value })}
                    {...amountInputHandlers((price) => changeItem({ price }))}
                  />
                  <label htmlFor={itemIds.gross}>Bruto</label>
                  <span className="receipt-note__unit">
                    <input
                      id={itemIds.gross}
                      className="receipt-note__num"
                      value={item.gross}
                      inputMode="decimal"
                      maxLength={12}
                      autoComplete="off"
                      onChange={(e) => changeItem({ gross: e.target.value })}
                    />
                    Kg
                  </span>
                  <label htmlFor={itemIds.net}>Neto</label>
                  <span className="receipt-note__unit">
                    <input
                      id={itemIds.net}
                      className="receipt-note__num receipt-note__highlight"
                      value={item.net}
                      inputMode="decimal"
                      maxLength={12}
                      autoComplete="off"
                      onChange={(e) => changeItem({ net: e.target.value })}
                    />
                    Kg
                  </span>

                  <div className="receipt-note__crates">
                    <span className="receipt-note__crates-title">Novih</span>
                    <span className="receipt-note__crates-title">Starih</span>
                    <label htmlFor={itemIds.newReceived}>Primljeno</label>
                    <input
                      id={itemIds.newReceived}
                      className="receipt-note__num"
                      value={item.newReceived}
                      inputMode="numeric"
                      maxLength={6}
                      onChange={(e) => changeItem({ newReceived: e.target.value })}
                    />
                    <label htmlFor={itemIds.oldReceived}>Primljeno</label>
                    <input
                      id={itemIds.oldReceived}
                      className="receipt-note__num"
                      value={item.oldReceived}
                      inputMode="numeric"
                      maxLength={6}
                      onChange={(e) => changeItem({ oldReceived: e.target.value })}
                    />
                    <label htmlFor={itemIds.newIssued}>Izdato</label>
                    <input
                      id={itemIds.newIssued}
                      className="receipt-note__num"
                      value={item.newIssued}
                      inputMode="numeric"
                      maxLength={6}
                      onChange={(e) => changeItem({ newIssued: e.target.value })}
                    />
                    <label htmlFor={itemIds.oldIssued}>Izdato</label>
                    <input
                      id={itemIds.oldIssued}
                      className="receipt-note__num"
                      value={item.oldIssued}
                      inputMode="numeric"
                      maxLength={6}
                      onChange={(e) => changeItem({ oldIssued: e.target.value })}
                    />
                  </div>
                </fieldset>

                <div className="screen__actions">
                  <ActionButton icon="📄" label="Novi" onClick={() => items.startNew()} disabled={itemsLocked} />
                  <ActionButton icon="✔" label="Snimi" type="submit" primary disabled={itemsLocked} />
                  <ActionButton icon="✖" label="Briši" onClick={items.remove} danger disabled={itemsLocked} />
                  <StatusLine status={items.status} />
                </div>
              </form>

              <ScreenGrid loadState={items.loadState} errorText="Stavke nisu učitane." onRetry={items.retryLoad}>
                <DataGrid
                  label="Stavke prijemnog lista"
                  detail
                  columns={ENTRY_ITEM_COLUMNS}
                  rows={items.items}
                  getRowKey={itemKey}
                  selectedKey={items.editingKey}
                  onSelect={items.selectRecord}
                  exportName="stavke-prijemnog-lista"
                  xmlNames={{ root: 'receiptNoteItems', row: 'item' }}
                  onPrint={(rows) => print(printList('Stavke prijemnog lista', ENTRY_ITEM_COLUMNS, rows, itemKey))}
                  onMessage={(kind, text) => items.setStatus({ kind, text })}
                />
              </ScreenGrid>
              <p className="receipt-note__hint">
                NAPOMENA: Na paletni list treba prijaviti samo jednu stavku voća i do dve stavke ambalaže (nova i stara)
              </p>
            </section>
          </div>
        )}

        {ready && tab === 'list' && (
          <div className="receipt-note__list" role="tabpanel" aria-label="Listanje prijemnih listova">
            <div className="receipt-note__list-notes">
              <div className="receipt-note__row">
                <label htmlFor={ids.filter}>Otkupno mesto</label>
                <select
                  id={ids.filter}
                  value={filterPointId}
                  onChange={(e) => {
                    setFilterPointId(Number(e.target.value))
                    selectListNote(null)
                  }}
                >
                  <option value={0} />
                  {pointOptions}
                </select>
              </div>
              <div className="screen__grid">
                <DataGrid
                  label="Prijemni listovi"
                  columns={NOTE_COLUMNS}
                  rows={shownNotes}
                  getRowKey={noteKey}
                  selectedKey={listNoteId === null ? null : String(listNoteId)}
                  onSelect={(n) => selectListNote(n.id)}
                  exportName="prijemni-listovi"
                  xmlNames={{ root: 'receiptNotes', row: 'receiptNote' }}
                  onPrint={(rows) => print(printList('Prijemni listovi', NOTE_COLUMNS, rows, noteKey))}
                  onMessage={(kind, text) => setListStatus({ kind, text })}
                />
              </div>
              <div className="receipt-note__list-actions">
                <ActionButton icon="✖" label="Briši prijemni list" danger onClick={deleteListNote} disabled={listBusy} />
                <StatusLine status={listStatus} />
              </div>
            </div>
            <div className="receipt-note__list-items">
              <ScreenGrid
                loadState={listNoteId === null || listItemsLoaded ? 'ready' : 'loading'}
                errorText="Stavke nisu učitane."
                onRetry={() => setItemsVersion((v) => v + 1)}
              >
                <DataGrid
                  label="Stavke izabranog prijemnog lista"
                  detail
                  columns={listItemColumns(listNote?.date ?? '')}
                  rows={listItems}
                  getRowKey={itemKey}
                  selectedKey={listItemId === null ? null : String(listItemId)}
                  onSelect={(it) => setListItemId(it.id)}
                  exportName="stavke-prijemnog-lista"
                  xmlNames={{ root: 'receiptNoteItems', row: 'item' }}
                  onPrint={(rows) =>
                    print(printList('Stavke prijemnog lista', listItemColumns(listNote?.date ?? ''), rows, itemKey))
                  }
                  onMessage={(kind, text) => setListStatus({ kind, text })}
                />
              </ScreenGrid>
            </div>
          </div>
        )}
      </main>

      <ScreenFooter />

      {lookup === 'supplier' && (
        <LookupDialog
          title="Dobavljači"
          icon="🧑‍💼"
          columns={SUPPLIER_LOOKUP_COLUMNS}
          rows={lists.suppliers}
          getRowKey={supplierKey}
          initialKey={supplier?.code ?? null}
          onPick={(s) => {
            setHeader((h) => ({ ...h, supplierCode: s.code }))
            setLookup(null)
          }}
          onClose={closeLookup}
          exportName="dobavljaci"
          xmlNames={{ root: 'suppliers', row: 'supplier' }}
          onPrint={(rows) => print(printList('Dobavljači', SUPPLIER_LOOKUP_COLUMNS, rows, supplierKey))}
        />
      )}
      {lookup === 'note' && (
        <LookupDialog
          title="Prijemni listovi"
          icon="🧺"
          columns={NOTE_LOOKUP_COLUMNS}
          rows={lookupNotes}
          getRowKey={noteKey}
          initialKey={openNote ? String(openNote.id) : null}
          onPick={(n) => {
            openExisting(n)
            setLookup(null)
          }}
          onClose={closeLookup}
          exportName="prijemni-listovi"
          xmlNames={{ root: 'receiptNotes', row: 'receiptNote' }}
          onPrint={(rows) => print(printList('Prijemni listovi', NOTE_COLUMNS, rows, noteKey))}
        />
      )}

      {/* Printed instead of the screen (see @media print in ScreenChrome.css). */}
      <section className="screen__print">{printJob}</section>
    </div>
  )
}
