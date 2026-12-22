import { DataGrid } from '../../components/DataGrid'
import { PREVIEW_MESSAGE } from '../../components/PreviewNotice'
import { ActionButton, StatusLine } from '../../components/ScreenChrome'
import { ENTRY_ITEM_COLUMNS, itemKey } from './columns'
import { InvoiceFormPanel } from './InvoiceFormPanel'
import { ItemEditor } from './ItemEditor'
import type { InvoiceEntry } from './useInvoiceEntry'

// Tab "Unos računa": the invoice header left; right the company name,
// "Tekstualna stavka", the item editor, Snimi / Brisanje / Novi dok. and the
// invoice's items (red detail grid).

export function EntryTab({ entry }: { entry: InvoiceEntry }) {
  const preview = () => entry.setStatus({ kind: 'info', text: PREVIEW_MESSAGE })

  return (
    <div className="invoice__entry">
      <form
        className="invoice__form"
        aria-label="Račun"
        onSubmit={(e) => {
          e.preventDefault()
          preview()
        }}
      >
        <InvoiceFormPanel draft={entry.draft} onChange={(field, value) => entry.setDraft((d) => ({ ...d, [field]: value }))} onSave={preview} />
      </form>

      <section className="invoice__items" aria-label="Stavke računa">
        <div className="invoice__items-head">
          <p className="invoice__company">Z.A. FRUIT d.o.o.</p>
          <button
            type="button"
            className="invoice__text-toggle"
            aria-pressed={entry.mode === 'text'}
            onClick={() => entry.setMode((m) => (m === 'text' ? 'article' : 'text'))}
          >
            <span aria-hidden="true">📝</span>
            Tekstualna stavka
          </button>
        </div>

        <form
          className="invoice__item-form"
          aria-label="Stavka"
          onSubmit={(e) => {
            e.preventDefault()
            preview()
          }}
        >
          <ItemEditor mode={entry.mode} item={entry.item} article={entry.article} onChange={entry.setItem} />
          {/* Lets Enter in an item field save the item, like Snimi. */}
          <button type="submit" hidden />
        </form>

        <div className="invoice__item-actions">
          <ActionButton icon="✔" label="Snimi" onClick={preview} primary />
          <ActionButton icon="➖" label="Brisanje" onClick={preview} danger />
          <ActionButton icon="➕" label="Novi dok." onClick={entry.startNew} />
          <StatusLine status={entry.status} />
        </div>

        <div className="screen__grid">
          <DataGrid
            label="Stavke računa"
            detail
            columns={ENTRY_ITEM_COLUMNS}
            rows={entry.items}
            getRowKey={itemKey}
            selectedKey={entry.itemKey}
            onSelect={entry.selectItem}
            exportName="stavke-racuna"
            xmlNames={{ root: 'invoiceItems', row: 'invoiceItem' }}
            onPrint={preview}
            onMessage={(kind, text) => entry.setStatus({ kind, text })}
          />
        </div>
      </section>
    </div>
  )
}
