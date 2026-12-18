import { useEffect, useRef, useState, type ReactNode } from 'react'
import { DataGrid, type GridColumn } from './DataGrid'
import { ScreenHeader, StatusLine, ToolbarButton, type Status } from './ScreenChrome'
import { BackArrowIcon } from './TileIcons'
import './LookupDialog.css'

// A list to pick one record from, opened by a 🔍 button next to a field
// (e.g. "Sifra dobavljaca" on Prijemni list). Looks like a small module
// screen: header with the title and Nazad, then the grid (docs/screens/COMMON.md,
// "Lookup"). Click selects a row; double-click or Enter picks it; Nazad or
// Escape closes without picking.

// The dialog is as wide as its grid, so give every column a width: a
// column without one counts as UNSIZED_COLUMN. Extra: the ⧉ / scrollbar
// column, the grid frame and the dialog's side padding (LookupDialog.css).
const UNSIZED_COLUMN = 200
const EXTRA_WIDTH = 17 + 2 + 2 * 18
const MIN_WIDTH = 460

interface LookupDialogProps<T> {
  title: string
  icon: ReactNode
  columns: GridColumn<T>[]
  rows: T[]
  getRowKey: (row: T) => string
  /** The row to start on, e.g. the one already in the field. */
  initialKey?: string | null
  onPick: (row: T) => void
  onClose: () => void
  exportName: string
  xmlNames: { root: string; row: string }
  onPrint: (rows: T[]) => void
}

export function LookupDialog<T>({
  title,
  icon,
  columns,
  rows,
  getRowKey,
  initialKey = null,
  onPick,
  onClose,
  exportName,
  xmlNames,
  onPrint,
}: LookupDialogProps<T>) {
  const [selectedKey, setSelectedKey] = useState<string | null>(initialKey)
  const [status, setStatus] = useState<Status | null>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const width = Math.max(MIN_WIDTH, columns.reduce((sum, c) => sum + (c.width ?? UNSIZED_COLUMN), EXTRA_WIDTH))

  // Start in the grid so ↑/↓ and Enter work at once; Escape closes.
  useEffect(() => {
    boxRef.current?.querySelector<HTMLElement>('.data-grid__scroll')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !(e.target instanceof HTMLInputElement)) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="lookup" role="presentation">
      <div
        ref={boxRef}
        className="lookup__box screen"
        style={{ width: `min(92vw, ${width}px)` }}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <ScreenHeader icon={icon} title={title}>
          <nav className="screen__toolbar" aria-label="Akcije">
            <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onClose} />
          </nav>
        </ScreenHeader>
        <div className="lookup__grid">
          <DataGrid
            label={title}
            columns={columns}
            rows={rows}
            getRowKey={getRowKey}
            selectedKey={selectedKey}
            onSelect={(row) => setSelectedKey(getRowKey(row))}
            onActivate={onPick}
            exportName={exportName}
            xmlNames={xmlNames}
            onPrint={onPrint}
            onMessage={(kind, text) => setStatus({ kind, text })}
          />
        </div>
        <p className="lookup__hint">
          Dvoklik ili Enter bira red. <StatusLine status={status} />
        </p>
      </div>
    </div>
  )
}
