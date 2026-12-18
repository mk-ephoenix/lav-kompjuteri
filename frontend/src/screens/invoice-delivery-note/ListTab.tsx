import { useId, useState } from 'react'
import { DataGrid } from '../../components/DataGrid'
import { StatusLine, type Status } from '../../components/ScreenChrome'
import { formatPrintDate } from '../../utils/formatDate'
import { formatDecimal } from '../../utils/formatNumber'
import { INVOICE_COLUMNS, invoiceKey, itemKey, LIST_ITEM_COLUMNS } from './columns'
import { invoiceValue, SAMPLE_INVOICES, type Invoice } from './sampleData'

// Tab "Pregled računa": the selected invoice's summary and what to print
// ("Štampati") on top, every invoice left and its items right (red detail grid).

/** Which document Štampa prints. */
export type PrintKind = 'invoice' | 'invoiceDeliveryNote' | 'deliveryNote'

const PRINT_KINDS: readonly { id: PrintKind; label: string }[] = [
  { id: 'invoice', label: 'Račun' },
  { id: 'invoiceDeliveryNote', label: 'Račun-otpremnica' },
  { id: 'deliveryNote', label: 'Otpremnica' },
]

interface ListTabProps {
  selectedKey: string | null
  onSelect: (inv: Invoice) => void
  /** Double-click / Enter: open the invoice in "Unos računa". */
  onOpen: (inv: Invoice) => void
  printKind: PrintKind
  onPrintKind: (kind: PrintKind) => void
  status: Status | null
  onStatus: (status: Status | null) => void
  onPreview: () => void
}

/** A read-only box with a label, for the selected invoice's summary. */
function Shown({ label, value, className }: { label: string; value: string; className?: string }) {
  const id = useId()
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <input id={id} className={className} value={value} readOnly tabIndex={-1} />
    </>
  )
}

export function ListTab({ selectedKey, onSelect, onOpen, printKind, onPrintKind, status, onStatus, onPreview }: ListTabProps) {
  const [itemRowKey, setItemRowKey] = useState<string | null>(null)
  const printName = useId()
  const noteId = useId()
  const selected = SAMPLE_INVOICES.find((inv) => invoiceKey(inv) === selectedKey) ?? null

  return (
    <div className="invoice__list">
      <div className="invoice__summary">
        <div className="invoice__summary-buyer">
          <Shown label="Kupac:" value={selected?.customerName ?? ''} className="invoice__summary-wide" />
        </div>
        <div className="invoice__summary-numbers">
          <Shown label="BROJ:" value={selected ? String(selected.number) : ''} />
          <Shown label="Datum:" value={selected ? formatPrintDate(selected.date) : ''} />
          <Shown label="Iznos:" value={selected ? formatDecimal(invoiceValue(selected)) : ''} className="invoice__summary-amount" />
        </div>
        <div className="invoice__summary-note">
          <label htmlFor={noteId}>Napomena:</label>
          <textarea id={noteId} value={selected?.note ?? ''} readOnly tabIndex={-1} rows={2} />
        </div>
        <fieldset className="invoice__print-kind">
          <legend>Štampati</legend>
          {PRINT_KINDS.map((k) => (
            <label key={k.id}>
              <input type="radio" name={printName} checked={printKind === k.id} onChange={() => onPrintKind(k.id)} />
              {k.label}
            </label>
          ))}
        </fieldset>
        <StatusLine status={status} />
      </div>

      <div className="invoice__list-grids">
        <section className="invoice__list-invoices" aria-label="Računi">
          <div className="screen__grid">
            <DataGrid
              label="Računi"
              dark
              columns={INVOICE_COLUMNS}
              rows={SAMPLE_INVOICES}
              getRowKey={invoiceKey}
              selectedKey={selectedKey}
              onSelect={(inv) => {
                onSelect(inv)
                setItemRowKey(null)
                onStatus(null)
              }}
              onActivate={onOpen}
              exportName="racuni"
              xmlNames={{ root: 'invoices', row: 'invoice' }}
              onPrint={onPreview}
              onMessage={(kind, text) => onStatus({ kind, text })}
            />
          </div>
        </section>
        <section className="invoice__list-items" aria-label="Stavke računa">
          <div className="screen__grid">
            <DataGrid
              label="Stavke računa"
              detail
              columns={LIST_ITEM_COLUMNS}
              rows={selected?.items ?? []}
              getRowKey={itemKey}
              selectedKey={itemRowKey}
              onSelect={(it) => setItemRowKey(itemKey(it))}
              exportName="stavke-racuna"
              xmlNames={{ root: 'invoiceItems', row: 'invoiceItem' }}
              onPrint={onPreview}
              onMessage={(kind, text) => onStatus({ kind, text })}
            />
          </div>
        </section>
      </div>
    </div>
  )
}
