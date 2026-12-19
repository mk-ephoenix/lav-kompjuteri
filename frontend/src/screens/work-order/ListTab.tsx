import { useState } from 'react'
import { DataGrid } from '../../components/DataGrid'
import { PREVIEW_MESSAGE } from '../../components/PreviewNotice'
import { StatusLine, type Status } from '../../components/ScreenChrome'
import { ScreenTabs } from '../../components/ScreenTabs'
import { ITEM_TABS, lineKey, ORDER_COLUMNS, orderKey, type ItemTab } from './columns'
import { ItemsGrid } from './ItemsGrid'
import { SAMPLE_WORK_ORDERS, type WorkOrder } from './sampleData'

// Tab "Listanje radnih naloga": every work order (left) and the selected
// order's items (right) on the item tabs Ambalaza / Rad / Ucinci.

interface ListTabProps {
  selected: WorkOrder | null
  onSelect: (o: WorkOrder) => void
  /** Double-click / Enter: open the order in Unos radnog naloga. */
  onOpen: (o: WorkOrder) => void
  /** Under the orders grid; also shows Štampaj's message. */
  status: Status | null
  setStatus: (status: Status | null) => void
}

export function ListTab({ selected, onSelect, onOpen, status, setStatus }: ListTabProps) {
  const [itemTab, setItemTab] = useState<ItemTab>('packaging')
  const [itemKey, setItemKey] = useState<string | null>(null)
  const onMessage = (kind: 'info' | 'error', text: string) => setStatus({ kind, text })

  return (
    <div className="work-order__list">
      <section className="work-order__list-left" aria-label="Radni nalozi">
        <div className="screen__grid">
          <DataGrid
            label="Radni nalozi"
            columns={ORDER_COLUMNS}
            rows={SAMPLE_WORK_ORDERS}
            getRowKey={orderKey}
            selectedKey={selected ? orderKey(selected) : null}
            onSelect={(o) => {
              onSelect(o)
              setItemKey(null)
            }}
            onActivate={onOpen}
            exportName="radni-nalozi"
            xmlNames={{ root: 'workOrders', row: 'workOrder' }}
            onPrint={() => onMessage('info', PREVIEW_MESSAGE)}
            onMessage={onMessage}
          />
        </div>
        <StatusLine status={status} />
      </section>

      <section className="work-order__items" aria-label="Stavke radnog naloga">
        <ScreenTabs
          label="Stavke radnog naloga"
          tabs={ITEM_TABS}
          value={itemTab}
          onChange={(t) => {
            setItemTab(t)
            setItemKey(null)
          }}
        />
        <div className="work-order__items-body">
          <ItemsGrid
            tab={itemTab}
            order={selected}
            selectedKey={itemKey}
            onSelect={(line) => setItemKey(lineKey(line))}
            onMessage={onMessage}
          />
        </div>
      </section>
    </div>
  )
}
