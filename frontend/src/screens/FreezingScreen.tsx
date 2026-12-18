import { useMemo, useRef, useState, type ReactNode } from 'react'
import { deleteFreezing, listFormedPallets, listFreezingPallets } from '../api/freezing'
import { DataGrid } from '../components/DataGrid'
import { PrintedList, ScreenFooter, ScreenGrid, ScreenHeader, StatusLine, ToolbarButton, type Status } from '../components/ScreenChrome'
import { ScreenTabs, type ScreenTab } from '../components/ScreenTabs'
import { BackArrowIcon } from '../components/TileIcons'
import { useLoadedList } from '../hooks/useLoadedList'
import { usePrintJob } from '../hooks/usePrintJob'
import { DELETE_FAILED, errorMessage } from '../hooks/useRecordList'
import type { Freezing, Pallet } from '../types/freezing'
import {
  FORMED_COLUMNS,
  FREEZING_COLUMNS,
  FREEZING_PRINT_COLUMNS,
  freezingKey,
  FROZEN_COLUMNS,
  PALLET_TOTALS,
  palletKey,
  printColumns,
} from './freezing/columns'
import { draftFrom } from './freezing/draft'
import { EntryTab, PALLETS_FAILED } from './freezing/EntryTab'
import { FreezingPrintout } from './freezing/FreezingPrintout'
import { useFreezingForm } from './freezing/useFreezingForm'
import './FreezingScreen.css'

// Spec: docs/screens/freezing/DESCRIPTION.md and the screenshots next to it.
// Two tabs: "Unos zamrzavanja" (form + pallets) and "Listanje zamrzavanja"
// (all freezings + the pallets of the selected one). Štampaj prints one
// freezing's record (Evidencija zamrzavanja).

type Tab = 'entry' | 'list'

const TABS: readonly ScreenTab<Tab>[] = [
  { id: 'entry', label: 'Unos zamrzavanja' },
  { id: 'list', label: 'Listanje zamrzavanja' },
]

const LOAD_FAILED = 'Zamrzavanja nisu učitana.'
const SELECT_FIRST = 'Izaberite zamrzavanje u tabeli.'

const FORMED_PRINT = printColumns(FORMED_COLUMNS)
const FROZEN_PRINT = printColumns(FROZEN_COLUMNS)

interface FreezingScreenProps {
  onBack: () => void
}

export function FreezingScreen({ onBack }: FreezingScreenProps) {
  const [tab, setTab] = useState<Tab>('entry')
  const form = useFreezingForm()
  const { list } = form
  const [printJob, print] = usePrintJob<ReactNode>()
  const tunnelRef = useRef<HTMLInputElement>(null)

  // Dodaj / Skini move rows between the entry tab's lists in place (EntryTab).
  // Bumped after deleting a freezing, whose pallets become formed again.
  const [formedReload, setFormedReload] = useState(0)
  // Bumped when Listanje zamrzavanja is shown or a freezing is deleted:
  // "Zamrznute palete" loads again, so it shows the moves made on Unos.
  const [frozenReload, setFrozenReload] = useState(0)

  const changeTab = (next: Tab) => {
    if (next === 'list' && tab !== 'list') setFrozenReload((n) => n + 1)
    setTab(next)
  }

  // ---- Unos zamrzavanja ----
  const formed = useLoadedList(listFormedPallets, formedReload, PALLETS_FAILED)
  const savedId = form.saved?.id ?? 0
  const entryLoad = useMemo(() => (savedId === 0 ? null : () => listFreezingPallets(savedId)), [savedId])
  // Loads again when another freezing comes into the form.
  const entryPallets = useLoadedList(entryLoad, 0, PALLETS_FAILED)

  const startNew = () => {
    form.startNew()
    tunnelRef.current?.focus()
  }

  // ---- Listanje zamrzavanja ----
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const selected = form.items.find((f) => freezingKey(f) === selectedKey) ?? null
  const selectedId = selected?.id ?? 0
  const listLoad = useMemo(() => (selectedId === 0 ? null : () => listFreezingPallets(selectedId)), [selectedId])
  const frozen = useLoadedList(listLoad, frozenReload, PALLETS_FAILED)
  const [frozenKey, setFrozenKey] = useState<string | null>(null)
  const [listStatus, setListStatus] = useState<Status | null>(null)
  const [deleting, setDeleting] = useState(false)

  /** Double-click / Enter: the freezing goes into the form on Unos zamrzavanja. */
  const openInEntry = (f: Freezing) => {
    if (list.busy) return
    form.selectRecord(f)
    changeTab('entry')
  }

  const removeSelected = async () => {
    if (deleting) return
    if (!selected) {
      setListStatus({ kind: 'error', text: SELECT_FIRST })
      return
    }
    if (!window.confirm(`Obrisati zamrzavanje ${selected.number}?`)) return
    setDeleting(true)
    try {
      await deleteFreezing(selected.id)
      const key = freezingKey(selected)
      list.removeItem(key)
      if (list.editingKey === key) form.startNew()
      setSelectedKey(null)
      setFormedReload((n) => n + 1)
      setFrozenReload((n) => n + 1)
      setListStatus({ kind: 'info', text: 'Zamrzavanje je obrisano.' })
    } catch (err) {
      setListStatus({ kind: 'error', text: errorMessage(err, DELETE_FAILED) })
    } finally {
      setDeleting(false)
    }
  }

  // ---- Printing ----
  const printRecord = () => {
    if (tab === 'entry') {
      print(<FreezingPrintout draft={list.draft} />)
    } else if (!selected) {
      setListStatus({ kind: 'error', text: SELECT_FIRST })
    } else {
      print(<FreezingPrintout draft={draftFrom(selected)} />)
    }
  }
  const printPallets = (title: string, rows: Pallet[], onFreezing: boolean) =>
    print(<PrintedList title={title} columns={onFreezing ? FROZEN_PRINT : FORMED_PRINT} rows={rows} getKey={palletKey} />)

  return (
    <div className="screen freezing">
      <ScreenHeader icon="❄️" title="Zamrzavanje">
        <nav className="screen__toolbar" aria-label="Akcije">
          {tab === 'list' && (
            <ToolbarButton
              icon={<span className="freezing__delete-icon">✖</span>}
              label="Brisanje"
              disabled={deleting || !list.ready}
              onClick={() => void removeSelected()}
            />
          )}
          {/* Unos prints the form, so only the list tab waits for the list. */}
          <ToolbarButton icon="🖨️" label="Štampaj" disabled={tab === 'list' && !list.ready} onClick={printRecord} />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>

      <ScreenTabs label="Zamrzavanje" tabs={TABS} value={tab} onChange={changeTab} />

      <main className="screen__main freezing__main" role="tabpanel" aria-label={TABS.find((t) => t.id === tab)?.label}>
        {tab === 'entry' && (
          <EntryTab
            form={form}
            formed={formed}
            pallets={entryPallets}
            tunnelRef={tunnelRef}
            onNew={startNew}
            onPrintPallets={printPallets}
          />
        )}

        {tab === 'list' && (
          <div className="freezing__row">
            <section className="freezing__list" aria-label="Zamrzavanja">
              <div className="freezing__list-head">
                <h2 className="freezing__grid-title">Zamrzavanja</h2>
                <StatusLine status={listStatus} />
              </div>
              <ScreenGrid loadState={list.loadState} errorText={LOAD_FAILED} onRetry={list.retryLoad}>
                <DataGrid
                  label="Zamrzavanja"
                  columns={FREEZING_COLUMNS}
                  rows={form.items}
                  getRowKey={freezingKey}
                  selectedKey={selectedKey}
                  onSelect={(f) => {
                    if (deleting) return
                    setSelectedKey(freezingKey(f))
                    setListStatus(null)
                  }}
                  onActivate={openInEntry}
                  exportName="zamrzavanja"
                  xmlNames={{ root: 'freezings', row: 'freezing' }}
                  onPrint={(rows) =>
                    print(
                      <PrintedList
                        title="Zamrzavanja"
                        columns={FREEZING_PRINT_COLUMNS}
                        rows={rows}
                        getKey={freezingKey}
                      />,
                    )
                  }
                  onMessage={(kind, text) => setListStatus({ kind, text })}
                />
              </ScreenGrid>
            </section>

            <section className="freezing__pallets freezing__pallets--frozen" aria-label="Zamrznute palete">
              <h2 className="freezing__grid-title">Zamrznute palete</h2>
              <ScreenGrid loadState={frozen.loadState} errorText={frozen.errorText} onRetry={frozen.retry}>
                <DataGrid
                  label="Zamrznute palete"
                  detail
                  columns={FROZEN_COLUMNS}
                  rows={frozen.items}
                  getRowKey={palletKey}
                  selectedKey={frozenKey}
                  onSelect={(p) => setFrozenKey(palletKey(p))}
                  exportName="palete"
                  xmlNames={{ root: 'pallets', row: 'pallet' }}
                  onPrint={(rows) => printPallets('Zamrznute palete', rows, true)}
                  onMessage={(kind, text) => setListStatus({ kind, text })}
                  totals={PALLET_TOTALS}
                />
              </ScreenGrid>
            </section>
          </div>
        )}
      </main>

      <ScreenFooter />

      {/* Printed instead of the screen (see @media print in ScreenChrome.css). */}
      <section className="screen__print">{printJob}</section>
    </div>
  )
}
