import { useId } from 'react'
import { TextField } from '../../components/FormFields'
import type { InvoiceArticle } from './sampleData'
import type { ItemDraft, ItemMode, PriceMode } from './useInvoiceEntry'

// "Unos računa", right: the item being entered, either an article ("Šifra",
// quantity, price, discount) or a text item ("Tekstualna stavka": free text
// with its own price and tax). The computed boxes stay 0.00 in the preview
// (TODO: their formulas, see the description).

const PRICE_MODES: readonly { id: PriceMode; label: string }[] = [
  { id: 'net', label: 'Po ceni bez PDV' },
  { id: 'sale', label: 'Po prodajnoj ceni' },
  { id: 'total', label: 'Po iznosu za naplatu' },
]

interface ItemEditorProps {
  mode: ItemMode
  item: ItemDraft
  article: InvoiceArticle | null
  onChange: (item: ItemDraft) => void
}

export function ItemEditor({ mode, item, article, onChange }: ItemEditorProps) {
  const ids = { text: useId(), priceMode: useId() }
  const set = (field: Exclude<keyof ItemDraft, 'priceMode'>) => (value: string) => onChange({ ...item, [field]: value })
  const computed = (label: string, value = '0.00') => <TextField label={label} value={value} onChange={() => {}} disabled amount />

  if (mode === 'article') {
    const code = item.articleCode.trim()
    return (
      <div className="invoice__item invoice__item--article">
        <TextField
          label="Šifra"
          value={item.articleCode}
          onChange={set('articleCode')}
          className="invoice-field--code"
          inputMode="numeric"
          maxLength={10}
          after={
            <span className="invoice__box invoice__box--name" aria-live="polite">
              {article?.name}
              {!article && code !== '' && <span className="invoice__not-found">Nema artikla sa tom šifrom.</span>}
            </span>
          }
        />
        <TextField
          label="Kolicina"
          value={item.quantity}
          onChange={set('quantity')}
          amount
          maxLength={12}
          disabled={!article}
          after={
            <>
              <span className="invoice__box invoice__box--unit" title="JM">
                {article?.unit}
              </span>
              <span className="invoice__box" aria-hidden="true" />
              <span className="invoice__box" aria-hidden="true" />
            </>
          }
        />
        <TextField label="Cena" value={(article?.price ?? 0).toFixed(4)} onChange={() => {}} disabled amount />
        <TextField
          label="Rabat %"
          value={item.discount}
          onChange={set('discount')}
          amount
          maxLength={6}
          after={<span className="invoice__box invoice__box--wide" aria-hidden="true" />}
        />
      </div>
    )
  }

  return (
    <div className="invoice__item invoice__item--text">
      <div className="invoice__text-column">
        <label htmlFor={ids.text}>Tekst za stampu</label>
        <textarea id={ids.text} value={item.text} onChange={(e) => set('text')(e.target.value)} maxLength={200} rows={3} />
        <fieldset className="invoice__price-modes">
          <legend className="visually-hidden">Cena</legend>
          {PRICE_MODES.map((m) => (
            <label key={m.id}>
              <input
                type="radio"
                name={ids.priceMode}
                checked={item.priceMode === m.id}
                onChange={() => onChange({ ...item, priceMode: m.id })}
              />
              {m.label}
            </label>
          ))}
        </fieldset>
      </div>
      <div className="invoice__text-fields">
        <TextField label="Kolicina" value={item.quantity} onChange={set('quantity')} amount maxLength={12} />
        <TextField label="Cena iz fakture" value={item.invoicePrice} onChange={set('invoicePrice')} amount maxLength={12} />
        <TextField label="Rabat %" value={item.discount} onChange={set('discount')} amount maxLength={6} />
        {computed('Osnovica za PDV')}
      </div>
      <div className="invoice__text-fields">
        <TextField label="JM" value={item.unit} onChange={set('unit')} className="invoice-field--unit" maxLength={5} />
        <TextField label="Procenat poreza" value={item.taxPercent} onChange={set('taxPercent')} amount maxLength={6} />
        {computed('Porez')}
        {computed('Cena', '0.000')}
        {computed('Krajnji iznos za naplatu')}
      </div>
    </div>
  )
}
