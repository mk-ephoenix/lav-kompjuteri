import { useId, useRef, useState, type FormEvent } from 'react'
import { DateField } from '../../components/DateField'
import { TextField } from '../../components/FormFields'
import { PREVIEW_MESSAGE } from '../../components/PreviewNotice'
import { ActionButton, StatusLine, type Status } from '../../components/ScreenChrome'
import { ScreenTabs } from '../../components/ScreenTabs'
import { ITEM_TABS, lineKey, type ItemTab } from './columns'
import { EMPTY_ITEM, toItemDraft, type OrderDraft } from './drafts'
import { ItemForm } from './ItemForm'
import { ItemsGrid } from './ItemsGrid'
import { WORK_ORDER_TYPES, type WorkOrder } from './sampleData'

// Tab "Unos radnog naloga": the order (left, Kreiraj radni nalog) and its
// items (right): the item tabs Ambalaza / Rad / Ucinci, each with its panel,
// Novi / Snimi / Briši and a red grid.

interface EntryTabProps {
  draft: OrderDraft
  onDraftChange: (draft: OrderDraft) => void
  /** The created order in the form (null for a new one); its items fill the grids. */
  order: WorkOrder | null
  /** Remounts the date fields when another order is loaded. */
  generation: number
  /** Under Kreiraj radni nalog; also shows Štampaj's message. */
  orderStatus: Status | null
  setOrderStatus: (status: Status | null) => void
}

export function EntryTab({ draft, onDraftChange, order, generation, orderStatus, setOrderStatus }: EntryTabProps) {
  const ids = { start: useId(), end: useId(), type: useId(), description: useId() }
  const set = (field: keyof OrderDraft) => (value: string) => onDraftChange({ ...draft, [field]: value })

  const [itemTab, setItemTab] = useState<ItemTab>('packaging')
  const [item, setItem] = useState(EMPTY_ITEM)
  const [itemKey, setItemKey] = useState<string | null>(null)
  const [itemStatus, setItemStatus] = useState<Status | null>(null)
  const firstItemRef = useRef<HTMLSelectElement & HTMLInputElement>(null)
  const notYet = (setStatus: (s: Status) => void) => () => setStatus({ kind: 'info', text: PREVIEW_MESSAGE })

  const createOrder = (e: FormEvent) => {
    e.preventDefault()
    notYet(setOrderStatus)()
  }

  const newItem = () => {
    setItem(EMPTY_ITEM)
    setItemKey(null)
    setItemStatus(null)
    firstItemRef.current?.focus()
  }

  const changeItemTab = (next: ItemTab) => {
    setItemTab(next)
    setItem(EMPTY_ITEM)
    setItemKey(null)
    setItemStatus(null)
  }

  return (
    <div className="work-order__entry">
      <form className="work-order__panel" onSubmit={createOrder}>
        <div className="work-order__fields">
          <TextField
            label="Broj radnog naloga"
            value={draft.number}
            onChange={set('number')}
            className="work-order__number"
            inputMode="numeric"
            maxLength={9}
          />
          <div className="form-field work-order__gap">
            <label htmlFor={ids.start}>Datum pocetka</label>
            <span className="form-field__input">
              <DateField key={`s${generation}`} id={ids.start} value={draft.startDate} onChange={set('startDate')} />
            </span>
          </div>
          <div className="form-field">
            <label htmlFor={ids.end}>Datum završetka</label>
            <span className="form-field__input">
              <DateField key={`e${generation}`} id={ids.end} value={draft.endDate} onChange={set('endDate')} />
            </span>
          </div>
          <div className="form-field">
            <label htmlFor={ids.type}>Tip radnog naloga</label>
            <span className="form-field__input">
              <select id={ids.type} value={draft.type} onChange={(e) => set('type')(e.target.value)}>
                {WORK_ORDER_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </span>
          </div>
          <div className="form-field work-order__description">
            <label htmlFor={ids.description}>Opis</label>
            <span className="form-field__input">
              <textarea
                id={ids.description}
                value={draft.description}
                onChange={(e) => set('description')(e.target.value)}
                maxLength={500}
              />
            </span>
          </div>
        </div>

        <div className="work-order__create">
          <ActionButton icon="✔" label="Kreiraj radni nalog" type="submit" primary />
        </div>
        <StatusLine status={orderStatus} />
      </form>

      <section className="work-order__items" aria-label="Stavke radnog naloga">
        <ScreenTabs label="Stavke radnog naloga" tabs={ITEM_TABS} value={itemTab} onChange={changeItemTab} />
        <div className="work-order__items-body">
          <ItemForm tab={itemTab} draft={item} onChange={setItem} firstRef={firstItemRef} />
          <div className="screen__actions work-order__actions">
            <ActionButton icon="📄" label="Novi" onClick={newItem} />
            <ActionButton icon="✔" label="Snimi" primary onClick={notYet(setItemStatus)} />
            <ActionButton icon="✖" label="Briši" danger onClick={notYet(setItemStatus)} />
            <StatusLine status={itemStatus} />
          </div>
          <ItemsGrid
            tab={itemTab}
            order={order}
            selectedKey={itemKey}
            onSelect={(line) => {
              setItemKey(lineKey(line))
              setItem(toItemDraft(line))
              setItemStatus(null)
            }}
            onMessage={(kind, text) => setItemStatus({ kind, text })}
          />
        </div>
      </section>
    </div>
  )
}
