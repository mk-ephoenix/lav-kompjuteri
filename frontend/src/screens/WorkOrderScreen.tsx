import { useState, type ReactNode } from 'react'
import { PreviewNotice } from '../components/PreviewNotice'
import { ScreenFooter, ScreenHeader, ToolbarButton, type Status } from '../components/ScreenChrome'
import { ScreenTabs, type ScreenTab } from '../components/ScreenTabs'
import { BackArrowIcon } from '../components/TileIcons'
import { usePrintJob } from '../hooks/usePrintJob'
import { toOrderDraft } from './work-order/drafts'
import { EntryTab } from './work-order/EntryTab'
import { ListTab } from './work-order/ListTab'
import { SAMPLE_WORK_ORDERS, type WorkOrder } from './work-order/sampleData'
import { WorkOrderPrintout } from './work-order/WorkOrderPrintout'
import './WorkOrderScreen.css'

// Spec: docs/screens/work-order/DESCRIPTION.md and the screenshots next to it.
// UI PREVIEW (COMMON.md, "UI Previews"): sample rows, no bindings. Kreiraj
// radni nalog, Snimi and Briši show PREVIEW_MESSAGE; Štampaj prints the open
// order (Unos) or the selected one (Listanje) with its sample items; tabs, selecting
// rows and typing work. Unos starts with the newest sample order open, so its
// item grids show rows.

type Tab = 'entry' | 'list'

const TABS: readonly ScreenTab<Tab>[] = [
  { id: 'entry', label: 'Unos radnog naloga' },
  { id: 'list', label: 'Listanje radnih naloga' },
]

interface WorkOrderScreenProps {
  onBack: () => void
}

export function WorkOrderScreen({ onBack }: WorkOrderScreenProps) {
  const [tab, setTab] = useState<Tab>('entry')
  const [open, setOpen] = useState<WorkOrder | null>(SAMPLE_WORK_ORDERS[0] ?? null)
  const [draft, setDraft] = useState(() => toOrderDraft(SAMPLE_WORK_ORDERS[0]))
  const [generation, setGeneration] = useState(0)
  const [selected, setSelected] = useState<WorkOrder | null>(null)
  const [entryStatus, setEntryStatus] = useState<Status | null>(null)
  const [listStatus, setListStatus] = useState<Status | null>(null)
  const [printJob, print] = usePrintJob<ReactNode>()

  const printOrder = () => {
    if (tab === 'entry') {
      setEntryStatus(null)
      print(<WorkOrderPrintout order={draft} packaging={open?.packaging ?? []} labor={open?.labor ?? []} outputs={open?.outputs ?? []} />)
      return
    }
    if (!selected) {
      setListStatus({ kind: 'error', text: 'Izaberite radni nalog u tabeli.' })
      return
    }
    setListStatus(null)
    print(<WorkOrderPrintout order={toOrderDraft(selected)} packaging={selected.packaging} labor={selected.labor} outputs={selected.outputs} />)
  }

  const openInEntry = (o: WorkOrder) => {
    setOpen(o)
    setDraft(toOrderDraft(o))
    setGeneration((g) => g + 1)
    setTab('entry')
  }

  return (
    <div className="screen work-order">
      <ScreenHeader icon="📋" title="Radni nalog">
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon="🖨️" label="Štampaj" onClick={printOrder} />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>
      <PreviewNotice />

      <ScreenTabs
        label="Radni nalog"
        tabs={TABS}
        value={tab}
        onChange={setTab}
      />

      <main className="screen__main work-order__main" role="tabpanel" aria-label={TABS.find((t) => t.id === tab)?.label}>
        {tab === 'entry' && (
          <EntryTab
            draft={draft}
            onDraftChange={setDraft}
            order={open}
            generation={generation}
            orderStatus={entryStatus}
            setOrderStatus={setEntryStatus}
          />
        )}
        {tab === 'list' && (
          <ListTab
            selected={selected}
            onSelect={setSelected}
            onOpen={openInEntry}
            status={listStatus}
            setStatus={setListStatus}
          />
        )}
      </main>

      <ScreenFooter />
      <section className="screen__print">{printJob}</section>
    </div>
  )
}
