import { useState, type ReactNode } from 'react'
import { listSettings } from '../api/app'
import { deletePallet, listPalletItems, listPallets } from '../api/pallets'
import type { GridColumn } from '../components/DataGrid'
import { PrintedList, ScreenFooter, ScreenHeader, ToolbarButton, type Status } from '../components/ScreenChrome'
import { ScreenTabs, type ScreenTab } from '../components/ScreenTabs'
import { BackArrowIcon, PalletIcon } from '../components/TileIcons'
import { useLoadedList } from '../hooks/useLoadedList'
import { usePrintJob } from '../hooks/usePrintJob'
import { DELETE_FAILED, errorMessage } from '../hooks/useRecordList'
import type { Pallet } from '../types/pallet'
import { printColumns } from '../utils/printColumns'
import { palletKey } from './pallet-forming/columns'
import { EntryTab, ITEMS_FAILED } from './pallet-forming/EntryTab'
import { ListTab, PALLETS_FAILED } from './pallet-forming/ListTab'
import { PalletPrintout } from './pallet-forming/PalletPrintout'
import { frozenMessage, withItems } from './pallet-forming/pallets'
import { SETTINGS_FAILED, SettingsTab } from './pallet-forming/SettingsTab'
import { usePalletEntry } from './pallet-forming/usePalletEntry'
import './PalletFormingScreen.css'

// Spec: docs/screens/pallet-forming/DESCRIPTION.md and the screenshots next to it.
// Three tabs: "Unos podataka" (make / fill a pallet sheet), "Listanje paletnih
// listova" (all sheets, delete, open) and "Podešavanje" (company settings).
// Štampaj paletni list prints one sheet.

type Tab = 'entry' | 'list' | 'settings'

const TABS: readonly ScreenTab<Tab>[] = [
  { id: 'entry', label: 'Unos podataka' },
  { id: 'list', label: 'Listanje paletnih listova' },
  { id: 'settings', label: 'Podešavanje' },
]

const SELECT_FIRST = 'Izaberite paletni list u tabeli.'
const CREATE_FIRST = 'Najpre kreirajte paletni list.'

interface PalletFormingScreenProps {
  onBack: () => void
}

export function PalletFormingScreen({ onBack }: PalletFormingScreenProps) {
  const [tab, setTab] = useState<Tab>('entry')
  const [printJob, print] = usePrintJob<ReactNode>()
  const [printing, setPrinting] = useState(false)

  const pallets = useLoadedList(listPallets, 0, PALLETS_FAILED)
  const settings = useLoadedList(listSettings, 0, SETTINGS_FAILED)
  const entry = usePalletEntry(pallets, settings)
  // Bumped after deleting a sheet: its items are free again.
  const [notesReload, setNotesReload] = useState(0)

  // ---- Listanje paletnih listova ----
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const selected = pallets.items.find((p) => palletKey(p) === selectedKey) ?? null
  const [listStatus, setListStatus] = useState<Status | null>(null)
  const [deleting, setDeleting] = useState(false)
  // Bumped when the list tab is shown, so its items grid shows the moves made on Unos.
  const [itemsReload, setItemsReload] = useState(0)

  // ---- Podešavanje ----
  const [settingsStatus, setSettingsStatus] = useState<Status | null>(null)

  const changeTab = (next: Tab) => {
    if (next === 'list' && tab !== 'list') setItemsReload((n) => n + 1)
    setTab(next)
  }

  /** Double-click / Enter on the list: the sheet opens in Unos podataka. */
  const openInEntry = (p: Pallet) => {
    if (entry.busy) return
    entry.openPallet(p)
    changeTab('entry')
  }

  const removeSelected = async () => {
    if (deleting) return
    if (!selected) {
      setListStatus({ kind: 'error', text: SELECT_FIRST })
      return
    }
    if (selected.freezingId !== 0) {
      setListStatus({ kind: 'error', text: frozenMessage(selected, 'obrisati') })
      return
    }
    if (!window.confirm(`Obrisati paletni list ${selected.number}?`)) return
    setDeleting(true)
    try {
      await deletePallet(selected.id)
      pallets.update((items) => items.filter((p) => p.id !== selected.id))
      if (entry.open?.id === selected.id) entry.startNew()
      setSelectedKey(null)
      setNotesReload((n) => n + 1)
      setListStatus({ kind: 'info', text: 'Paletni list je obrisan.' })
    } catch (err) {
      setListStatus({ kind: 'error', text: errorMessage(err, DELETE_FAILED) })
    } finally {
      setDeleting(false)
    }
  }

  // ---- Printing ----
  /** Prints one sheet with its items as they are now. */
  const printSheet = async (p: Pallet, setStatus: (s: Status) => void) => {
    setPrinting(true)
    try {
      const items = await listPalletItems(p.id)
      print(<PalletPrintout pallet={withItems(p, items)} items={items} printedAt={new Date()} />)
    } catch (err) {
      setStatus({ kind: 'error', text: errorMessage(err, ITEMS_FAILED) })
    } finally {
      setPrinting(false)
    }
  }

  const printRecord = () => {
    if (tab === 'entry') {
      if (entry.open === null) entry.setStatus({ kind: 'error', text: CREATE_FIRST })
      else void printSheet(entry.open, entry.setStatus)
    } else if (!selected) {
      setListStatus({ kind: 'error', text: SELECT_FIRST })
    } else {
      void printSheet(selected, setListStatus)
    }
  }

  const printGrid = <T,>(title: string, columns: GridColumn<T>[], rows: T[], getKey: (row: T) => string) =>
    print(<PrintedList title={title} columns={printColumns(columns)} rows={rows} getKey={getKey} />)

  return (
    <div className="screen pallet-forming">
      <ScreenHeader icon={<PalletIcon />} title="Formiranje paleta">
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton
            icon="🖨️"
            label="Štampaj paletni list"
            disabled={printing || tab === 'settings' || (tab === 'list' && pallets.loadState !== 'ready')}
            onClick={printRecord}
          />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>

      <ScreenTabs label="Formiranje paleta" tabs={TABS} value={tab} onChange={changeTab} />

      <main
        className="screen__main pallet-forming__main"
        role="tabpanel"
        aria-label={TABS.find((t) => t.id === tab)?.label}
      >
        {tab === 'entry' && <EntryTab entry={entry} notesReload={notesReload} onPrintGrid={printGrid} />}

        {tab === 'list' && (
          <ListTab
            pallets={pallets}
            selected={selected}
            onSelect={(p) => {
              if (deleting) return
              setSelectedKey(palletKey(p))
              setListStatus(null)
            }}
            onOpen={openInEntry}
            onDelete={() => void removeSelected()}
            deleting={deleting}
            itemsReload={itemsReload}
            status={listStatus}
            onMessage={(kind, text) => setListStatus({ kind, text })}
            onPrintGrid={printGrid}
          />
        )}

        {tab === 'settings' && <SettingsTab settings={settings} status={settingsStatus} setStatus={setSettingsStatus} />}
      </main>

      <ScreenFooter />

      {/* Printed instead of the screen (see @media print in ScreenChrome.css). */}
      <section className="screen__print">{printJob}</section>
    </div>
  )
}
