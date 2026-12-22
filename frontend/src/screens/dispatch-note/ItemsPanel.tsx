import { useState } from 'react'
import { DataGrid } from '../../components/DataGrid'
import { LookupButton, TextField } from '../../components/FormFields'
import { LookupDialog } from '../../components/LookupDialog'
import { PREVIEW_MESSAGE } from '../../components/PreviewNotice'
import { ActionButton, StatusLine, type Status } from '../../components/ScreenChrome'
import { useCompany } from '../../hooks/useCompany'
import { ARTICLE_COLUMNS, articleKey, entryItemColumns, itemKey } from './columns'
import { EMPTY_ITEM, toItemDraft, type ItemDraft } from './draft'
import { SAMPLE_ARTICLES, type DispatchItem } from './sampleData'

// Unos otpremnice, right: one item (Šifra with the article lookup, Bruto,
// Neto, Broj kutija), Snimi / Brisanje / Novi dok., and the note's items.

interface ItemsPanelProps {
  /** The items of the note in the form (empty for a new note). */
  items: DispatchItem[]
  /** Novi dok.: start a new dispatch note (the screen remounts this panel, which clears it). */
  onNewNote: () => void
}

export function ItemsPanel({ items, onNewNote }: ItemsPanelProps) {
  const company = useCompany()
  const [draft, setDraft] = useState<ItemDraft>(EMPTY_ITEM)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [status, setStatus] = useState<Status | null>(null)
  const [lookupOpen, setLookupOpen] = useState(false)
  const set = (field: keyof ItemDraft) => (value: string) => setDraft((d) => ({ ...d, [field]: value }))
  const notYet = () => setStatus({ kind: 'info', text: PREVIEW_MESSAGE })

  const code = draft.articleId.trim()
  const article = code === '' ? null : (SAMPLE_ARTICLES.find((a) => String(a.id) === code) ?? null)
  const columns = entryItemColumns(() => items)

  return (
    <section className="dispatch-note__items" aria-label="Stavke otpremnice">
      <h2 className="dispatch-note__company">{company.name}</h2>

      <div className="dispatch-note__item-form">
        <TextField
          label="Šifra"
          value={draft.articleId}
          onChange={set('articleId')}
          className="dispatch-note__code"
          inputMode="numeric"
          numeric
          maxLength={9}
          after={
            <>
              <LookupButton label="Izaberi artikal" onClick={() => setLookupOpen(true)} />
              <span className="dispatch-note__article" aria-live="polite">
                {article?.name ?? (code === '' ? '' : <em className="dispatch-note__missing">Nema artikla sa tom šifrom.</em>)}
              </span>
              {/* TODO: what the old app's third box after the name shows (unit?). */}
              <span className="dispatch-note__article dispatch-note__article--small" aria-hidden="true" />
            </>
          }
        />
        <TextField label="Bruto" value={draft.gross} onChange={set('gross')} className="dispatch-note__amount" amount maxLength={12} />
        <TextField label="Neto" value={draft.net} onChange={set('net')} className="dispatch-note__amount" amount maxLength={12} />
        <TextField
          label="Broj kutija"
          value={draft.boxes}
          onChange={set('boxes')}
          className="dispatch-note__amount"
          inputMode="numeric"
          numeric
          maxLength={9}
        />
      </div>

      <div className="screen__actions dispatch-note__actions">
        <ActionButton icon="✔" label="Snimi" primary onClick={notYet} />
        <ActionButton icon="−" label="Brisanje" danger onClick={notYet} />
        <ActionButton icon="+" label="Novi dok." onClick={onNewNote} />
        <StatusLine status={status} />
      </div>

      <div className="screen__grid dispatch-note__grid">
        <DataGrid
          label="Stavke otpremnice"
          detail
          columns={columns}
          rows={items}
          getRowKey={itemKey}
          selectedKey={selectedKey}
          onSelect={(it) => {
            setSelectedKey(itemKey(it))
            setDraft(toItemDraft(it))
            setStatus(null)
          }}
          exportName="stavke-otpremnice"
          xmlNames={{ root: 'dispatchNoteItems', row: 'item' }}
          onPrint={notYet}
          onMessage={(kind, text) => setStatus({ kind, text })}
        />
      </div>

      {lookupOpen && (
        <LookupDialog
          title="Artikli"
          icon="🍎"
          columns={ARTICLE_COLUMNS}
          rows={SAMPLE_ARTICLES}
          getRowKey={articleKey}
          initialKey={article ? articleKey(article) : null}
          onPick={(a) => {
            set('articleId')(String(a.id))
            setLookupOpen(false)
          }}
          onClose={() => setLookupOpen(false)}
          exportName="artikli"
          xmlNames={{ root: 'articles', row: 'article' }}
          onPrint={notYet}
        />
      )}
    </section>
  )
}
