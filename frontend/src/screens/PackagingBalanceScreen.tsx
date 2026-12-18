import { useState } from 'react'
import { PreviewNotice } from '../components/PreviewNotice'
import { ScreenFooter, ScreenHeader, ToolbarButton, type Status } from '../components/ScreenChrome'
import { ScreenTabs, type ScreenTab } from '../components/ScreenTabs'
import { BackArrowIcon, CrateIcon } from '../components/TileIcons'
import { BalanceTab } from './packaging-balance/BalanceTab'
import { MovementTab } from './packaging-balance/MovementTab'
import { OpeningTab } from './packaging-balance/OpeningTab'
import { SummaryTab } from './packaging-balance/SummaryTab'
import { previewStatus } from './packaging-balance/tabProps'
import './PackagingBalanceScreen.css'

// Spec: docs/screens/packaging-balance/DESCRIPTION.md and the screenshots next to it.
// UI preview: sample rows from packaging-balance/sampleData.ts; buttons that
// would load, save, delete or print show PREVIEW_MESSAGE.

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

interface PackagingBalanceScreenProps {
  onBack: () => void
}

export function PackagingBalanceScreen({ onBack }: PackagingBalanceScreenProps) {
  const [tab, setTab] = useState<Tab>('balance')
  // Each tab keeps its own status message (COMMON, Tabs).
  const [statuses, setStatuses] = useState<Partial<Record<Tab, Status | null>>>({})
  const tabProps = {
    status: statuses[tab] ?? null,
    onStatus: (status: Status | null) => setStatuses((s) => ({ ...s, [tab]: status })),
  }

  return (
    <div className="screen packaging-balance">
      <ScreenHeader icon={<CrateIcon />} title="Ambalaža - pregled">
        <nav className="screen__toolbar" aria-label="Akcije">
          {TOOLBAR_PRINT.has(tab) && <ToolbarButton icon="🖨️" label="Štampaj" onClick={() => tabProps.onStatus(previewStatus)} />}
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
        {tab === 'balance' && <BalanceTab {...tabProps} />}
        {tab === 'opening' && <OpeningTab {...tabProps} />}
        {tab === 'summary' && <SummaryTab {...tabProps} />}
        {tab === 'issue' && <MovementTab key="issue" issue {...tabProps} />}
        {tab === 'receive' && <MovementTab key="receive" issue={false} {...tabProps} />}
      </main>

      <ScreenFooter />
    </div>
  )
}
