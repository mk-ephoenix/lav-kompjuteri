import { useMemo, useState } from 'react'
import { listPalletItems } from '../../api/pallets'
import { DataGrid, type GridColumn } from '../../components/DataGrid'
import { ActionButton, ScreenGrid, StatusLine, type Status } from '../../components/ScreenChrome'
import { useLoadedList, type LoadedList } from '../../hooks/useLoadedList'
import type { Pallet } from '../../types/pallet'
import { LIST_ITEM_COLUMNS, PALLET_COLUMNS, PALLET_TOTALS, palletItemKey, palletKey } from './columns'
import { ITEMS_FAILED } from './EntryTab'

// Tab "Listanje paletnih listova": every sheet (left, ZBIR), the selected
// sheet's items (right), Briši paletni list under the left grid.

export const PALLETS_FAILED = 'Paletni listovi nisu učitani.'

interface ListTabProps {
  pallets: LoadedList<Pallet>
  selected: Pallet | null
  onSelect: (p: Pallet) => void
  /** Double-click / Enter: open the sheet in Unos podataka. */
  onOpen: (p: Pallet) => void
  onDelete: () => void
  deleting: boolean
  /** Bumped when the tab is shown, so the items show moves made on Unos podataka. */
  itemsReload: number
  status: Status | null
  onMessage: (kind: 'info' | 'error', text: string) => void
  onPrintGrid: <T>(title: string, columns: GridColumn<T>[], rows: T[], getKey: (row: T) => string) => void
}

export function ListTab({
  pallets,
  selected,
  onSelect,
  onOpen,
  onDelete,
  deleting,
  itemsReload,
  status,
  onMessage,
  onPrintGrid,
}: ListTabProps) {
  const selectedId = selected?.id ?? 0
  const itemsLoad = useMemo(() => (selectedId === 0 ? null : () => listPalletItems(selectedId)), [selectedId])
  const items = useLoadedList(itemsLoad, itemsReload, ITEMS_FAILED)
  const [itemKey, setItemKey] = useState<string | null>(null)

  return (
    <div className="pallet-forming__list">
      <section className="pallet-forming__list-left" aria-label="Paletni listovi">
        <div className="pallet-forming__grid pallet-forming__grid--pallets">
          <ScreenGrid loadState={pallets.loadState} errorText={pallets.errorText} onRetry={pallets.retry}>
            <DataGrid
              label="Paletni listovi"
              columns={PALLET_COLUMNS}
              rows={pallets.items}
              getRowKey={palletKey}
              selectedKey={selected ? palletKey(selected) : null}
              onSelect={onSelect}
              onActivate={onOpen}
              exportName="paletni-listovi"
              xmlNames={{ root: 'pallets', row: 'pallet' }}
              onPrint={(rows) => onPrintGrid('Paletni listovi', PALLET_COLUMNS, rows, palletKey)}
              onMessage={onMessage}
              totals={PALLET_TOTALS}
            />
          </ScreenGrid>
        </div>
        <div className="pallet-forming__list-actions">
          <ActionButton
            icon="✖"
            label="Briši paletni list"
            danger
            onClick={onDelete}
            disabled={deleting || pallets.loadState !== 'ready'}
          />
          <StatusLine status={status} />
        </div>
      </section>

      <section className="pallet-forming__grid pallet-forming__grid--list-items" aria-label="Stavke paletnog lista">
        <ScreenGrid loadState={items.loadState} errorText={items.errorText} onRetry={items.retry}>
          <DataGrid
            label="Stavke paletnog lista"
            detail
            columns={LIST_ITEM_COLUMNS}
            rows={items.items}
            getRowKey={palletItemKey}
            selectedKey={itemKey}
            onSelect={(it) => setItemKey(palletItemKey(it))}
            exportName="stavke-paletnog-lista"
            xmlNames={{ root: 'palletItems', row: 'item' }}
            onPrint={(rows) =>
              onPrintGrid(`Paletni list ${selected?.number ?? ''}`.trim(), LIST_ITEM_COLUMNS, rows, palletItemKey)
            }
            onMessage={onMessage}
          />
        </ScreenGrid>
      </section>
    </div>
  )
}
