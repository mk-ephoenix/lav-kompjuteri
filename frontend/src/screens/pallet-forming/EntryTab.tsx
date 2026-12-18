import { useMemo, useState } from 'react'
import {
  addPalletItem,
  listFreeReceiptNoteItems,
  listFreeReceiptNotes,
  listPalletItems,
  removePalletItem,
} from '../../api/pallets'
import { DataGrid, type GridColumn } from '../../components/DataGrid'
import { MoveButton } from '../../components/MoveButton'
import { ScreenGrid } from '../../components/ScreenChrome'
import { useLoadedList } from '../../hooks/useLoadedList'
import { errorMessage, SAVE_FAILED } from '../../hooks/useRecordList'
import type { FreeReceiptNoteItem, PalletItem } from '../../types/pallet'
import {
  FREE_ITEM_COLUMNS,
  freeItemKey,
  NOTE_COLUMNS,
  noteKey,
  palletItemKey,
  SHEET_COLUMNS,
  SHEET_TOTALS,
} from './columns'
import { byNoteNewestFirst, freeItemOf, freeNoteOf, withItems } from './pallets'
import { PalletPanel } from './PalletPanel'
import type { PalletEntry } from './usePalletEntry'

// Tab "Unos podataka": the sheet panel, and under "Popuni paletni list" the
// free receipt notes of the fruit, their free items (bottom), Dodaj / Skini
// and the sheet's items (right).

export const ITEMS_FAILED = 'Stavke nisu učitane.'
const NOTES_FAILED = 'Otkupni listovi nisu učitani.'
const CREATE_FIRST = 'Najpre kreirajte paletni list.'

const byId = (a: FreeReceiptNoteItem, b: FreeReceiptNoteItem) => a.id - b.id

interface EntryTabProps {
  entry: PalletEntry
  /** Bumped when the free notes must load again (a sheet was deleted). */
  notesReload: number
  /** A grid's "Print...". */
  onPrintGrid: <T>(title: string, columns: GridColumn<T>[], rows: T[], getKey: (row: T) => string) => void
}

export function EntryTab({ entry, notesReload, onPrintGrid }: EntryTabProps) {
  const { open, fruitId, setStatus } = entry
  const openId = open?.id ?? 0

  const notesLoad = useMemo(() => (fruitId === 0 ? null : () => listFreeReceiptNotes(fruitId)), [fruitId])
  const notes = useLoadedList(notesLoad, notesReload, NOTES_FAILED)
  const [noteKeySel, setNoteKeySel] = useState<string | null>(null)
  const selectedNote = notes.items.find((n) => noteKey(n) === noteKeySel) ?? null
  const noteId = selectedNote?.id ?? 0

  const itemsLoad = useMemo(
    () => (noteId === 0 || fruitId === 0 ? null : () => listFreeReceiptNoteItems(noteId, fruitId)),
    [noteId, fruitId],
  )
  const freeItems = useLoadedList(itemsLoad, 0, ITEMS_FAILED)
  const [freeKey, setFreeKey] = useState<string | null>(null)
  const selectedFree = freeItems.items.find((it) => freeItemKey(it) === freeKey) ?? null

  const sheetLoad = useMemo(() => (openId === 0 ? null : () => listPalletItems(openId)), [openId])
  const sheet = useLoadedList(sheetLoad, 0, ITEMS_FAILED)
  const [sheetKey, setSheetKey] = useState<string | null>(null)
  const selectedSheet = sheet.items.find((it) => palletItemKey(it) === sheetKey) ?? null

  const [moving, setMoving] = useState(false)
  const frozen = open !== null && open.freezingId !== 0
  const canMove = open !== null && !frozen && !moving && sheet.loadState === 'ready'
  const lockReason = open === null ? CREATE_FIRST : entry.frozenText

  /** Dodaj: the item goes on the sheet; it (and maybe its note) leaves the free grids. */
  const add = async (item: FreeReceiptNoteItem | null) => {
    if (!canMove || item === null) return
    setMoving(true)
    try {
      const added = await addPalletItem(open.id, item.id)
      const nextSheet = [...sheet.items, added]
      // Lists change in place, so the grids keep their sorting, searches and scroll.
      sheet.update(() => nextSheet)
      const rest = freeItems.items.filter((it) => it.id !== item.id)
      freeItems.update(() => rest)
      if (rest.length === 0) notes.update((ns) => ns.filter((n) => n.id !== item.receiptNoteId))
      setSheetKey(palletItemKey(added))
      entry.palletChanged(withItems(open, nextSheet))
      setStatus({ kind: 'info', text: 'Stavka je dodata.' })
    } catch (err) {
      setStatus({ kind: 'error', text: errorMessage(err, SAVE_FAILED) })
    } finally {
      setMoving(false)
    }
  }

  /** Skini: the item leaves the sheet and is free again (its note comes back if it was gone). */
  const remove = async (item: PalletItem | null) => {
    if (!canMove || item === null) return
    setMoving(true)
    try {
      await removePalletItem(item.id)
      const nextSheet = sheet.items.filter((it) => it.id !== item.id)
      sheet.update(() => nextSheet)
      notes.update((ns) =>
        ns.some((n) => n.id === item.receiptNoteId) ? ns : [...ns, freeNoteOf(item)].sort(byNoteNewestFirst),
      )
      if (noteId === item.receiptNoteId) {
        const free = freeItemOf(item)
        freeItems.update((items) => [...items.filter((it) => it.id !== free.id), free].sort(byId))
        setFreeKey(freeItemKey(free))
      }
      entry.palletChanged(withItems(open, nextSheet))
      setStatus({ kind: 'info', text: 'Stavka je skinuta.' })
    } catch (err) {
      setStatus({ kind: 'error', text: errorMessage(err, SAVE_FAILED) })
    } finally {
      setMoving(false)
    }
  }

  const gridMessage = (kind: 'info' | 'error', text: string) => setStatus({ kind, text })

  return (
    <div className="pallet-forming__entry">
      <PalletPanel entry={entry} hasItems={sheet.loadState !== 'ready' || sheet.items.length > 0} />

      <section className="pallet-forming__fill" aria-label="Popuni paletni list">
        <h2 className="pallet-forming__fill-title">Popuni paletni list</h2>

        <div className="pallet-forming__fill-row">
          <div className="pallet-forming__grid pallet-forming__grid--notes">
            <ScreenGrid loadState={notes.loadState} errorText={notes.errorText} onRetry={notes.retry}>
              <DataGrid
                label="Otkupni listovi"
                columns={NOTE_COLUMNS}
                rows={notes.items}
                getRowKey={noteKey}
                selectedKey={noteKeySel}
                onSelect={(n) => setNoteKeySel(noteKey(n))}
                exportName="otkupni-listovi"
                xmlNames={{ root: 'receiptNotes', row: 'receiptNote' }}
                onPrint={(rows) => onPrintGrid('Otkupni listovi', NOTE_COLUMNS, rows, noteKey)}
                onMessage={gridMessage}
              />
            </ScreenGrid>
          </div>

          <div className="pallet-forming__moves">
            <MoveButton
              direction="add"
              label="Dodaj"
              title={lockReason}
              onClick={() => void add(selectedFree)}
              disabled={!canMove || selectedFree === null}
            />
            <MoveButton
              direction="remove"
              label="Skini"
              title={lockReason}
              onClick={() => void remove(selectedSheet)}
              disabled={!canMove || selectedSheet === null}
            />
            <p className="pallet-forming__pick">
              Izaberi stavku otkupnog lista
              <span className="pallet-forming__pick-arrow" aria-hidden="true" />
            </p>
          </div>

          <div className="pallet-forming__grid pallet-forming__grid--sheet">
            <ScreenGrid loadState={sheet.loadState} errorText={sheet.errorText} onRetry={sheet.retry}>
              <DataGrid
                label="Paletni list"
                detail
                columns={SHEET_COLUMNS}
                rows={sheet.items}
                getRowKey={palletItemKey}
                selectedKey={sheetKey}
                onSelect={(it) => setSheetKey(palletItemKey(it))}
                onActivate={(it) => {
                  setSheetKey(palletItemKey(it))
                  void remove(it)
                }}
                exportName="stavke-paletnog-lista"
                xmlNames={{ root: 'palletItems', row: 'item' }}
                onPrint={(rows) =>
                  onPrintGrid(`Paletni list ${open?.number ?? ''}`.trim(), SHEET_COLUMNS, rows, palletItemKey)
                }
                onMessage={gridMessage}
                totals={SHEET_TOTALS}
              />
            </ScreenGrid>
          </div>
        </div>

        <div className="pallet-forming__grid pallet-forming__grid--items">
          <ScreenGrid loadState={freeItems.loadState} errorText={freeItems.errorText} onRetry={freeItems.retry}>
            <DataGrid
              label="Stavke otkupnog lista"
              detail
              columns={FREE_ITEM_COLUMNS}
              rows={freeItems.items}
              getRowKey={freeItemKey}
              selectedKey={freeKey}
              onSelect={(it) => setFreeKey(freeItemKey(it))}
              onActivate={(it) => {
                setFreeKey(freeItemKey(it))
                void add(it)
              }}
              exportName="stavke-otkupnog-lista"
              xmlNames={{ root: 'receiptNoteItems', row: 'item' }}
              onPrint={(rows) => onPrintGrid('Stavke otkupnog lista', FREE_ITEM_COLUMNS, rows, freeItemKey)}
              onMessage={gridMessage}
            />
          </ScreenGrid>
        </div>
      </section>
    </div>
  )
}
