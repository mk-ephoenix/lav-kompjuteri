import { useId, useRef } from 'react'
import {
  createPurchasePoint,
  deletePurchasePoint,
  listPurchasePoints,
  updatePurchasePoint,
} from '../api/purchasePoints'
import { DataGrid, type GridColumn } from '../components/DataGrid'
import {
  ActionButton,
  ScreenFooter,
  ScreenGrid,
  PrintedList,
  ScreenHeader,
  StatusLine,
  type PrintColumn,
  ToolbarButton,
} from '../components/ScreenChrome'
import { BackArrowIcon } from '../components/TileIcons'
import { usePrintJob } from '../hooks/usePrintJob'
import { useRecordList } from '../hooks/useRecordList'
import type { PurchasePoint } from '../types/purchasePoint'
import './PurchasePointScreen.css'

// Spec: docs/screens/purchase-point/DESCRIPTION.md and the screenshots next to it.
// The old app's two windows (a list with "Prijavi otkupno mesto", which only
// opened the edit window, and the edit window) are one screen here.

const COLUMNS: GridColumn<PurchasePoint>[] = [
  { id: 'id', label: 'Sifra', width: 70, value: (p) => String(p.id), sortValue: (p) => p.id },
  // No width: Naziv takes the rest of the grid's width.
  { id: 'name', label: 'Naziv', value: (p) => p.name },
]

const rowKey = (p: PurchasePoint) => String(p.id)

const PRINT_COLUMNS: PrintColumn<PurchasePoint>[] = [
  { label: 'Sifra', value: (p) => String(p.id) },
  { label: 'Naziv', value: (p) => p.name },
]

interface PurchasePointScreenProps {
  onBack: () => void
}

export function PurchasePointScreen({ onBack }: PurchasePointScreenProps) {
  const list = useRecordList<PurchasePoint, string>({
    load: listPurchasePoints,
    getKey: rowKey,
    emptyDraft: '',
    toDraft: (p) => p.name,
    fromDraft: (name, editing) => {
      const trimmed = name.trim()
      // Same rule and text as the Go side (backend/purchase_points.go), checked here first.
      if (trimmed === '') return 'Unesite naziv otkupnog mesta.'
      return { id: editing?.id ?? 0, name: trimmed }
    },
    create: createPurchasePoint,
    update: updatePurchasePoint,
    remove: (p) => deletePurchasePoint(p.id),
    messages: {
      saved: 'Otkupno mesto je sačuvano.',
      deleted: 'Otkupno mesto je obrisano.',
      selectFirst: 'Izaberite otkupno mesto u tabeli.',
      confirmDelete: (p) => `Obrisati otkupno mesto ${p.id} ${p.name}?`,
    },
  })
  const [printRows, print] = usePrintJob<PurchasePoint[]>()
  const nameRef = useRef<HTMLInputElement>(null)
  const codeId = useId()
  const nameId = useId()
  const { ready, busy } = list

  const handleNew = () => {
    list.startNew()
    nameRef.current?.focus()
  }

  return (
    <div className="screen purchase-point">
      <ScreenHeader icon="🗺️" title="Otkupno mesto">
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon="🖨️" label="Štampaj" disabled={!ready} onClick={() => print(list.items)} />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>

      <main className="screen__main">
        <form className="purchase-point__form" aria-label="Otkupno mesto" onSubmit={list.save}>
          <div className="purchase-point__panel">
            <label htmlFor={codeId}>Sifra</label>
            {/* Assigned by the database; empty for a new purchase point until it is saved. */}
            <input id={codeId} className="purchase-point__code" value={list.current?.id ?? ''} readOnly tabIndex={-1} />
            <label htmlFor={nameId}>Naziv</label>
            <input
              id={nameId}
              ref={nameRef}
              className="purchase-point__name"
              value={list.draft}
              onChange={(e) => list.setDraft(e.target.value)}
              maxLength={60}
              autoComplete="off"
            />
          </div>

          <div className="screen__actions">
            <ActionButton icon="📄" label="Novi" onClick={handleNew} disabled={busy || !ready} />
            <ActionButton icon="✔" label="Snimi" type="submit" primary disabled={busy || !ready} />
            <ActionButton icon="✖" label="Briši" onClick={list.remove} danger disabled={busy || !ready} />
            <StatusLine status={list.status} />
          </div>
        </form>

        <ScreenGrid loadState={list.loadState} errorText="Otkupna mesta nisu učitana." onRetry={list.retryLoad}>
          <DataGrid
            label="Otkupna mesta"
            columns={COLUMNS}
            rows={list.items}
            getRowKey={rowKey}
            selectedKey={list.editingKey}
            onSelect={list.selectRecord}
            exportName="otkupna-mesta"
            xmlNames={{ root: 'purchasePoints', row: 'purchasePoint' }}
            onPrint={print}
            onMessage={(kind, text) => list.setStatus({ kind, text })}
          />
        </ScreenGrid>
      </main>

      <ScreenFooter />

      {/* Printed instead of the screen (see @media print in ScreenChrome.css). */}
      <section className="screen__print">{printRows && (
          <PrintedList title="Otkupna mesta" columns={PRINT_COLUMNS} rows={printRows} getKey={rowKey} />
        )}</section>
    </div>
  )
}
