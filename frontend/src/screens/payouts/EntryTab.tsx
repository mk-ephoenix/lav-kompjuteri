import { useId, type Ref } from 'react'
import { DataGrid } from '../../components/DataGrid'
import { DateField } from '../../components/DateField'
import { LookupButton, TextField } from '../../components/FormFields'
import { ActionButton, ScreenGrid, StatusLine } from '../../components/ScreenChrome'
import type { Payment } from '../../types/payment'
import { PAYMENT_KINDS } from '../../utils/payments'
import { AMOUNT_TOTALS, ENTRY_COLUMNS, paymentKey } from './columns'
import type { PayoutForm } from './usePayoutForm'
import type { Suppliers } from './useSuppliers'

// Tab "Unos": the payout form, Novi / Snimi / Briši / Uvoz isplata, and the
// payouts of the supplier in "Šifra dobavljača" (a detail grid).

interface EntryTabProps {
  form: PayoutForm
  suppliers: Suppliers
  /** The payouts of the supplier in the form, newest first. */
  rows: Payment[]
  codeRef: Ref<HTMLInputElement>
  onNew: () => void
  onLookup: () => void
  onImport: () => void
  onPrintRows: (rows: Payment[]) => void
}

export function EntryTab({ form, suppliers, rows, codeRef, onNew, onLookup, onImport, onPrintRows }: EntryTabProps) {
  const { list, setSupplierCode } = form
  const { draft, setDraft, busy, ready } = list
  const dateId = useId()
  const code = draft.supplierCode.trim()
  const supplier = suppliers.find(code)

  return (
    <>
      <form className="payouts__form" aria-label="Isplata" onSubmit={list.save}>
        <div className="payouts__panel">
          <TextField
            label="Šifra dobavljača"
            value={draft.supplierCode}
            onChange={setSupplierCode}
            inputRef={codeRef}
            className="payouts-field--code"
            inputMode="numeric"
            numeric
            maxLength={10}
            after={
              <LookupButton
                label="Izaberi dobavljača"
                onClick={onLookup}
                disabled={suppliers.suppliers.state !== 'ready'}
              />
            }
          />
          <TextField
            label="Isplaćeni iznos"
            value={draft.amount}
            onChange={(amount) => setDraft((d) => ({ ...d, amount }))}
            className="payouts-field--amount"
            inputMode="decimal"
            numeric
            maxLength={15}
          />
          <div className="form-field payouts-field--date">
            <label htmlFor={dateId}>Datum isplate</label>
            <span className="form-field__input">
              <DateField id={dateId} value={draft.date} onChange={(date) => setDraft((d) => ({ ...d, date }))} />
            </span>
          </div>
          <TextField
            label="Broj priznanice"
            value={draft.receiptNumber}
            onChange={(receiptNumber) => setDraft((d) => ({ ...d, receiptNumber }))}
            className="payouts-field--receipt"
            maxLength={20}
          />
          <TextField
            label="Tekuci racun"
            value={draft.bankAccount}
            onChange={(bankAccount) => setDraft((d) => ({ ...d, bankAccount }))}
            className="payouts-field--account"
            maxLength={40}
          />
          <TextField
            label="Napomena"
            value={draft.note}
            onChange={(note) => setDraft((d) => ({ ...d, note }))}
            className="payouts-field--note"
            maxLength={200}
          />

          <fieldset className="payouts__kind">
            <legend>Tip isplate</legend>
            {PAYMENT_KINDS.map((k) => (
              <label key={k.id}>
                <input
                  type="radio"
                  name="payout-kind"
                  checked={draft.kind === k.id}
                  onChange={() => setDraft((d) => ({ ...d, kind: k.id }))}
                />
                {k.label}
              </label>
            ))}
          </fieldset>

          <div className="payouts__supplier" aria-live="polite">
            {suppliers.suppliers.state === 'error' ? (
              <p className="payouts__note">
                {suppliers.suppliers.message}{' '}
                <button type="button" className="payouts__retry" onClick={suppliers.retry}>
                  Pokušaj ponovo
                </button>
              </p>
            ) : supplier ? (
              <>
                <p className="payouts__supplier-name">{supplier.name}</p>
                {supplier.city && <p>{supplier.city}</p>}
                {supplier.registrationNumber && <p>Matični broj: {supplier.registrationNumber}</p>}
              </>
            ) : (
              code !== '' &&
              suppliers.suppliers.state === 'ready' && <p className="payouts__note">Nema dobavljača sa tom šifrom.</p>
            )}
          </div>
        </div>

        <div className="screen__actions">
          <ActionButton icon="📄" label="Novi" onClick={onNew} disabled={busy || !ready} />
          <ActionButton icon="✔" label="Snimi" type="submit" primary disabled={busy || !ready} />
          <ActionButton icon="✖" label="Briši" onClick={list.remove} danger disabled={busy || !ready} />
          <ActionButton
            icon="📥"
            label="Uvoz isplata"
            onClick={onImport}
            disabled={busy || !ready || suppliers.suppliers.state !== 'ready'}
          />
          <StatusLine status={list.status} />
        </div>
      </form>

      <ScreenGrid loadState={list.loadState} errorText="Isplate nisu učitane." onRetry={list.retryLoad}>
        <DataGrid
          label="Isplate izabranog dobavljača"
          detail
          columns={ENTRY_COLUMNS}
          rows={rows}
          getRowKey={paymentKey}
          selectedKey={list.editingKey}
          onSelect={list.selectRecord}
          exportName="isplate"
          xmlNames={{ root: 'payouts', row: 'payout' }}
          onPrint={onPrintRows}
          onMessage={(kind, text) => list.setStatus({ kind, text })}
          totals={AMOUNT_TOTALS}
        />
      </ScreenGrid>
    </>
  )
}
