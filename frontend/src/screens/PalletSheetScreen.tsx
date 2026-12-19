import { useState, type FormEvent, type ReactNode } from 'react'
import { DataGrid } from '../components/DataGrid'
import { PREVIEW_MESSAGE, PreviewNotice } from '../components/PreviewNotice'
import { ActionButton, ScreenFooter, ScreenHeader, StatusLine, ToolbarButton, type Status } from '../components/ScreenChrome'
import { BackArrowIcon, BarcodeIcon } from '../components/TileIcons'
import { usePrintJob } from '../hooks/usePrintJob'
import { toIsoDate } from '../utils/formatDate'
import { SHEET_COLUMNS, sheetKey } from './pallet-sheet/columns'
import { emptyDraft, toDraft } from './pallet-sheet/draft'
import { SAMPLE_SHEETS, type PalletSheet } from './pallet-sheet/sampleData'
import { PalletSheetPrintout } from './pallet-sheet/PalletSheetPrintout'
import { SheetFormPanel } from './pallet-sheet/SheetFormPanel'
import './PalletSheetScreen.css'

// Spec: docs/screens/pallet-sheet/DESCRIPTION.md and the screenshots next to it.
// UI PREVIEW (COMMON.md, "UI Previews"): sample rows, no bindings. Snimi,
// Brisanje and the grid's Print... show PREVIEW_MESSAGE; Štampaj prints the
// pallet label of the sheet in the form; clicking a row loads it into the form.

interface PalletSheetScreenProps {
  onBack: () => void
}

export function PalletSheetScreen({ onBack }: PalletSheetScreenProps) {
  const [draft, setDraft] = useState(() => emptyDraft(toIsoDate(new Date())))
  const [generation, setGeneration] = useState(0)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [status, setStatus] = useState<Status | null>(null)
  const notYet = () => setStatus({ kind: 'info', text: PREVIEW_MESSAGE })

  const [printJob, print] = usePrintJob<ReactNode>()
  const printLabel = () => {
    if (!draft.number.trim()) {
      setStatus({ kind: 'error', text: 'Unesite broj paletnog lista.' })
      return
    }
    setStatus(null)
    print(<PalletSheetPrintout sheet={draft} printedAt={new Date()} />)
  }

  const load = (s: PalletSheet) => {
    setSelectedKey(sheetKey(s))
    setDraft(toDraft(s))
    setGeneration((g) => g + 1)
    setStatus(null)
  }

  const save = (e: FormEvent) => {
    e.preventDefault()
    notYet()
  }

  return (
    <div className="screen pallet-sheet">
      <ScreenHeader icon={<BarcodeIcon />} title="Presipanje">
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon={<span className="pallet-sheet__delete-icon">✖</span>} label="Brisanje" onClick={notYet} />
          <ToolbarButton icon="🖨️" label="Štampaj" onClick={printLabel} />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>
      <PreviewNotice />

      <main className="screen__main pallet-sheet__main">
        <div className="pallet-sheet__row">
          <form className="pallet-sheet__form" onSubmit={save}>
            <p className="pallet-sheet__kicker">Presipanje zamrzavanja</p>
            <h2 className="pallet-sheet__heading">FORMIRANJE PALETNOG LISTA ROBE</h2>
            <SheetFormPanel draft={draft} onChange={setDraft} generation={generation} />
            <div className="pallet-sheet__actions">
              <ActionButton icon="✔" label="Snimi" type="submit" primary />
              <StatusLine status={status} />
            </div>
          </form>

          <section className="screen__grid pallet-sheet__grid" aria-label="Paletni listovi">
            <DataGrid
              label="Paletni listovi"
              columns={SHEET_COLUMNS}
              rows={SAMPLE_SHEETS}
              getRowKey={sheetKey}
              selectedKey={selectedKey}
              onSelect={load}
              exportName="presipanje"
              xmlNames={{ root: 'palletSheets', row: 'palletSheet' }}
              onPrint={notYet}
              onMessage={(kind, text) => setStatus({ kind, text })}
            />
          </section>
        </div>
      </main>

      <ScreenFooter />
      <section className="screen__print">{printJob}</section>
    </div>
  )
}
