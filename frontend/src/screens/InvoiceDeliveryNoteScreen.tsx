import { useState, type ReactNode } from 'react'
import { PREVIEW_MESSAGE, PreviewNotice } from '../components/PreviewNotice'
import { ScreenFooter, ScreenHeader, ToolbarButton, type Status } from '../components/ScreenChrome'
import { ScreenTabs, type ScreenTab } from '../components/ScreenTabs'
import { BackArrowIcon } from '../components/TileIcons'
import { usePrintJob } from '../hooks/usePrintJob'
import { invoiceKey } from './invoice-delivery-note/columns'
import { EntryTab } from './invoice-delivery-note/EntryTab'
import { InvoicePrintout } from './invoice-delivery-note/InvoicePrintout'
import { ListTab, type PrintKind } from './invoice-delivery-note/ListTab'
import { SAMPLE_INVOICES, type Invoice } from './invoice-delivery-note/sampleData'
import { draftFrom, useInvoiceEntry } from './invoice-delivery-note/useInvoiceEntry'
import './InvoiceDeliveryNoteScreen.css'

// Spec: docs/screens/invoice-delivery-note/DESCRIPTION.md and the screenshots next to it.
// UI preview: sample invoices from invoice-delivery-note/sampleData.ts; buttons
// that would save or delete show PREVIEW_MESSAGE. Štampa prints the `Račun`
// (the open invoice, or the one selected on Pregled računa); the other kinds
// have no old printout yet and show PREVIEW_MESSAGE. Tabs, selecting,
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

  const [printJob, print] = usePrintJob<ReactNode>()

  const showPreview = () => (tab === 'entry' ? entry.setStatus(preview) : setListStatus(preview))

  const printInvoice = () => {
    if (tab === 'entry') {
      entry.setStatus(null)
      print(<InvoicePrintout invoice={entry.draft} items={entry.items} />)
      return
    }
    const selected = SAMPLE_INVOICES.find((inv) => invoiceKey(inv) === selectedKey)
    if (!selected) {
      setListStatus({ kind: 'error', text: 'Izaberite račun u tabeli.' })
      return
    }
    if (printKind !== 'invoice') {
      setListStatus(preview)
      return
    }
    setListStatus(null)
    print(<InvoicePrintout invoice={draftFrom(selected)} items={selected.items} />)
  }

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
          <ToolbarButton icon="🖨️" label="Štampa" onClick={printInvoice} />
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
      <section className="screen__print">{printJob}</section>
    </div>
  )
}
