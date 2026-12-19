import { useState, type ReactNode } from 'react'
import { PreviewNotice } from '../components/PreviewNotice'
import { ScreenFooter, ScreenHeader, ToolbarButton, type Status } from '../components/ScreenChrome'
import { ScreenTabs, type ScreenTab } from '../components/ScreenTabs'
import { BackArrowIcon, CrateIcon } from '../components/TileIcons'
import { usePrintJob } from '../hooks/usePrintJob'
import { toIsoDate } from '../utils/formatDate'
import { BalanceTab } from './packaging-balance/BalanceTab'
import { MovementTab } from './packaging-balance/MovementTab'
import { OpeningTab } from './packaging-balance/OpeningTab'
import { PackagingCardPrintout, PackagingSummaryPrintout } from './packaging-balance/Printouts'
import { SAMPLE_MOVEMENTS, SAMPLE_SUMMARY, SAMPLE_SUPPLIERS } from './packaging-balance/sampleData'
import { SummaryTab, type SummaryFilter } from './packaging-balance/SummaryTab'
import { previewStatus } from './packaging-balance/tabProps'
import './PackagingBalanceScreen.css'

// Spec: docs/screens/packaging-balance/DESCRIPTION.md and the screenshots next to it.
// UI preview: sample rows from packaging-balance/sampleData.ts; buttons that
// would load, save or delete show PREVIEW_MESSAGE. Štampaj prints the
// Kartica ambalaže (Pregled ambalaže) and the Pregled izdate i primljene
// ambalaže (zbirno stanje); Početno stanje prints the two revers itself.
// Izdavanje / Prijem ambalaže have no old printout yet (PREVIEW_MESSAGE).

type Tab = 'balance' | 'opening' | 'summary' | 'issue' | 'receive'

const TABS: readonly ScreenTab<Tab>[] = [
  { id: 'balance', label: 'Pregled ambalaže' },
  { id: 'opening', label: 'Početno stanje' },
  { id: 'summary', label: 'Ambalaza zbirno stanje' },
  { id: 'issue', label: 'Izdavanje ambalaže' },
  { id: 'receive', label: 'Prijem ambalaže' },
]

/** Tabs with Štampaj in the toolbar; the others print with their own button. */
const TOOLBAR_PRINT: ReadonlySet<Tab> = new Set<Tab>(['balance', 'summary'])

/** The first movement's date: the period's start when Od is empty. */
const FIRST_DATE = SAMPLE_MOVEMENTS.reduce((min, m) => (m.date < min ? m.date : min), SAMPLE_MOVEMENTS[0]?.date ?? '')

interface PackagingBalanceScreenProps {
  onBack: () => void
}

export function PackagingBalanceScreen({ onBack }: PackagingBalanceScreenProps) {
  const [tab, setTab] = useState<Tab>('balance')
  // Each tab keeps its own status message (COMMON, Tabs).
  const [statuses, setStatuses] = useState<Partial<Record<Tab, Status | null>>>({})
  const [balanceSupplier, setBalanceSupplier] = useState(SAMPLE_SUPPLIERS[0].code)
  const [summaryFilter, setSummaryFilter] = useState<SummaryFilter>({ from: '', to: '', packaging: '' })
  const [printJob, print] = usePrintJob<ReactNode>()
  const tabProps = {
    status: statuses[tab] ?? null,
    onStatus: (status: Status | null) => setStatuses((s) => ({ ...s, [tab]: status })),
    print,
  }

  const printTab = () => {
    tabProps.onStatus(null)
    if (tab === 'balance') {
      const supplier = SAMPLE_SUPPLIERS.find((s) => s.code === balanceSupplier)
      if (!supplier) {
        tabProps.onStatus({ kind: 'error', text: 'Izaberite dobavljača.' })
        return
      }
      print(<PackagingCardPrintout supplier={supplier} movements={SAMPLE_MOVEMENTS.filter((m) => m.supplierCode === supplier.code)} />)
    } else if (tab === 'summary') {
      const rows = summaryFilter.packaging ? SAMPLE_SUMMARY.filter((r) => r.packagingName === summaryFilter.packaging) : SAMPLE_SUMMARY
      print(
        <PackagingSummaryPrintout
          rows={rows.map((r, i) => ({ ...r, rowNumber: i + 1 }))}
          from={summaryFilter.from || FIRST_DATE}
          to={summaryFilter.to || toIsoDate(new Date())}
        />,
      )
    } else {
      tabProps.onStatus(previewStatus)
    }
  }

  return (
    <div className="screen packaging-balance">
      <ScreenHeader icon={<CrateIcon />} title="Ambalaža - pregled">
        <nav className="screen__toolbar" aria-label="Akcije">
          {TOOLBAR_PRINT.has(tab) && <ToolbarButton icon="🖨️" label="Štampaj" onClick={printTab} />}
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>
      <PreviewNotice />

      <ScreenTabs label="Ambalaža - pregled" tabs={TABS} value={tab} onChange={setTab} />

      <main
        className="screen__main packaging-balance__main"
        role="tabpanel"
        aria-label={TABS.find((t) => t.id === tab)?.label}
      >
        {tab === 'balance' && <BalanceTab supplierCode={balanceSupplier} onSupplierCode={setBalanceSupplier} {...tabProps} />}
        {tab === 'opening' && <OpeningTab {...tabProps} />}
        {tab === 'summary' && <SummaryTab filter={summaryFilter} onFilter={setSummaryFilter} {...tabProps} />}
        {tab === 'issue' && <MovementTab key="issue" issue {...tabProps} />}
        {tab === 'receive' && <MovementTab key="receive" issue={false} {...tabProps} />}
      </main>

      <ScreenFooter />
      <section className="screen__print">{printJob}</section>
    </div>
  )
}
