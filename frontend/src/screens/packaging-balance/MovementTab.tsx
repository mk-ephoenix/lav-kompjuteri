import { useId, useMemo, useState, type FormEvent } from 'react'
import { DataGrid } from '../../components/DataGrid'
import { DateField } from '../../components/DateField'
import { LookupButton, TextField } from '../../components/FormFields'
import { LookupDialog } from '../../components/LookupDialog'
import { ActionButton, StatusLine } from '../../components/ScreenChrome'
import { toIsoDate } from '../../utils/formatDate'
import { documentColumns, documentTotals, movementKey, SUPPLIER_LOOKUP_COLUMNS, supplierKey } from './columns'
import { SAMPLE_MOVEMENTS, SAMPLE_PACKAGING, SAMPLE_PURCHASE_POINTS, SAMPLE_SUPPLIERS } from './sampleData'
import { previewStatus, type TabProps } from './tabProps'

// Tabs "Izdavanje ambalaže" (crates given to a supplier) and "Prijem
// ambalaže" (crates returned): a document (purchase point, number, date,
// supplier) left; the packaging and count, Snimi / Briši / Štampaj and the
// document's lines right. In the preview the grid shows the sample lines of
// the supplier in the field.

interface MovementTabProps extends TabProps {
  /** true: Izdavanje ambalaže, false: Prijem ambalaže. */
  issue: boolean
}

export function MovementTab({ issue, status, onStatus }: MovementTabProps) {
  const [purchasePoint, setPurchasePoint] = useState('')
  const [documentNumber, setDocumentNumber] = useState('')
  const [date, setDate] = useState(() => toIsoDate(new Date()))
  const [supplierCode, setSupplierCode] = useState('')
  const [packaging, setPackaging] = useState('')
  const [quantity, setQuantity] = useState('0')
  const [rowKey, setRowKey] = useState<string | null>(null)
  const [lookupOpen, setLookupOpen] = useState(false)
  const ids = { purchasePoint: useId(), date: useId(), packaging: useId() }

  const code = supplierCode.trim()
  const supplier = SAMPLE_SUPPLIERS.find((s) => s.code === code) ?? null
  const rows = useMemo(
    () => SAMPLE_MOVEMENTS.filter((m) => m.supplierCode === code && (issue ? m.newIssued : m.newReceived) > 0),
    [code, issue],
  )
  const columns = useMemo(() => documentColumns(issue), [issue])
  const totals = useMemo(() => documentTotals(issue), [issue])
  const preview = () => onStatus(previewStatus)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    preview()
  }

  return (
    <form className="packaging-balance__movement" aria-label={issue ? 'Izdavanje ambalaže' : 'Prijem ambalaže'} onSubmit={submit}>
      <div className="packaging-balance__document">
        <div className="packaging-balance__document-fields">
          <label htmlFor={ids.purchasePoint}>Otkupno mesto</label>
          <select id={ids.purchasePoint} value={purchasePoint} onChange={(e) => setPurchasePoint(e.target.value)}>
            <option value="" />
            {SAMPLE_PURCHASE_POINTS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <TextField
            label="Broj dokumenta"
            value={documentNumber}
            onChange={setDocumentNumber}
            className="packaging-balance-field--short"
            maxLength={20}
          />
          <div className="form-field">
            <label htmlFor={ids.date}>Datum</label>
            <span className="form-field__input">
              <DateField id={ids.date} value={date} onChange={setDate} />
            </span>
          </div>
          <TextField
            label="Sifra dobavljača"
            value={supplierCode}
            onChange={(v) => {
              setSupplierCode(v)
              setRowKey(null)
            }}
            className="packaging-balance-field--code"
            inputMode="numeric"
            numeric
            maxLength={10}
            after={<LookupButton label="Izaberi dobavljača" onClick={() => setLookupOpen(true)} />}
          />
        </div>
        <div className="packaging-balance__supplier-box" aria-live="polite">
          {supplier && (
            <>
              <strong>{supplier.name}</strong>
              <span>{supplier.address}</span>
              <span>{supplier.city}</span>
            </>
          )}
          {!supplier && code !== '' && <span className="packaging-balance__not-found">Nema dobavljača sa tom šifrom.</span>}
        </div>
      </div>

      <div className="packaging-balance__lines">
        <div className="packaging-balance__line-fields">
          <label htmlFor={ids.packaging}>Ambalaza</label>
          <select id={ids.packaging} value={packaging} onChange={(e) => setPackaging(e.target.value)}>
            <option value="" />
            {SAMPLE_PACKAGING.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <TextField
            label={issue ? 'Izdato' : 'Vraćeno'}
            value={quantity}
            onChange={setQuantity}
            className="packaging-balance-field--quantity"
            inputMode="numeric"
            numeric
            maxLength={6}
          />
        </div>
        <div className="packaging-balance__line-actions">
          <ActionButton icon="✔" label="Snimi" type="submit" primary />
          <ActionButton icon="✖" label="Briši" onClick={preview} danger />
          <ActionButton icon="🖨️" label="Štampaj" onClick={preview} />
          <StatusLine status={status} />
        </div>
        <div className="screen__grid packaging-balance__document-grid">
          <DataGrid
            label={issue ? 'Izdata ambalaža' : 'Primljena ambalaža'}
            detail
            columns={columns}
            rows={rows}
            getRowKey={movementKey}
            selectedKey={rowKey}
            onSelect={(m) => {
              setRowKey(movementKey(m))
              setPackaging(m.packagingName)
              setQuantity(String(issue ? m.newIssued : m.newReceived))
              onStatus(null)
            }}
            exportName={issue ? 'izdata-ambalaza' : 'primljena-ambalaza'}
            xmlNames={{ root: 'packagingMovements', row: 'packagingMovement' }}
            onPrint={preview}
            onMessage={(kind, text) => onStatus({ kind, text })}
            totals={totals}
          />
        </div>
      </div>

      {lookupOpen && (
        <LookupDialog
          title="Dobavljači"
          icon="👨‍🌾"
          columns={SUPPLIER_LOOKUP_COLUMNS}
          rows={SAMPLE_SUPPLIERS}
          getRowKey={supplierKey}
          initialKey={supplier ? supplierKey(supplier) : null}
          onPick={(s) => {
            setSupplierCode(s.code)
            setRowKey(null)
            setLookupOpen(false)
          }}
          onClose={() => setLookupOpen(false)}
          exportName="dobavljaci"
          xmlNames={{ root: 'suppliers', row: 'supplier' }}
          onPrint={preview}
        />
      )}
    </form>
  )
}
