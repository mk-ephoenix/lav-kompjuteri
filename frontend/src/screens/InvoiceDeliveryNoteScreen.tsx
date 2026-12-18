import { useState } from 'react'
import { PREVIEW_MESSAGE, PreviewNotice } from '../components/PreviewNotice'
import { ScreenFooter, ScreenHeader, ToolbarButton, type Status } from '../components/ScreenChrome'
import { ScreenTabs, type ScreenTab } from '../components/ScreenTabs'
import { BackArrowIcon } from '../components/TileIcons'
import { invoiceKey } from './invoice-delivery-note/columns'
import { EntryTab } from './invoice-delivery-note/EntryTab'
import { ListTab, type PrintKind } from './invoice-delivery-note/ListTab'
import type { Invoice } from './invoice-delivery-note/sampleData'
import { useInvoiceEntry } from './invoice-delivery-note/useInvoiceEntry'
import './InvoiceDeliveryNoteScreen.css'

// Spec: docs/screens/invoice-delivery-note/DESCRIPTION.md and the screenshots next to it.
// UI preview: sample invoices from invoice-delivery-note/sampleData.ts; buttons
// that would save, delete or print show PREVIEW_MESSAGE. Tabs, selecting,
// typing, Tekstualna stavka, Novi dok. and opening an invoice from the list work.

type Tab = 'entry' | 'list'

const TABS: readonly ScreenTab<Tab>[] = [
  { id: 'entry', label: 'Unos računa' },
  { id: 'list', label: 'Pregled računa' },
]

const preview: Status = { kind: 'info', text: PREVIEW_MESSAGE }

interface InvoiceDeliveryNoteScreenProps {
  onBack: () => void
}

export function InvoiceDeliveryNoteScreen({ onBack }: InvoiceDeliveryNoteScreenProps) {
  const [tab, setTab] = useState<Tab>('entry')
  const entry = useInvoiceEntry()
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [printKind, setPrintKind] = useState<PrintKind>('invoice')
  const [listStatus, setListStatus] = useState<Status | null>(null)

  const showPreview = () => (tab === 'entry' ? entry.setStatus(preview) : setListStatus(preview))

  const openInEntry = (inv: Invoice) => {
    setSelectedKey(invoiceKey(inv))
    entry.open(inv)
    setTab('entry')
  }

  return (
    <div className="screen invoice">
      <ScreenHeader icon="🧾" title="Računi-Otpremnice">
        <nav className="screen__toolbar" aria-label="Akcije">
          {tab === 'list' && (
            <ToolbarButton icon={<span className="invoice__delete-icon">✖</span>} label="Brisanje" onClick={showPreview} />
          )}
          <ToolbarButton icon="🖨️" label="Štampa" onClick={showPreview} />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>
      <PreviewNotice />

      <ScreenTabs label="Računi-Otpremnice" tabs={TABS} value={tab} onChange={setTab} />

      <main className="screen__main invoice__main" role="tabpanel" aria-label={TABS.find((t) => t.id === tab)?.label}>
        {tab === 'entry' && <EntryTab entry={entry} />}
        {tab === 'list' && (
          <ListTab
            selectedKey={selectedKey}
            onSelect={(inv) => setSelectedKey(invoiceKey(inv))}
            onOpen={openInEntry}
            printKind={printKind}
            onPrintKind={setPrintKind}
            status={listStatus}
            onStatus={setListStatus}
            onPreview={() => setListStatus(preview)}
          />
        )}
      </main>

      <ScreenFooter />
    </div>
  )
}
