import type { SupplierCardData } from '../types/printouts'
import { useCompany } from '../hooks/useCompany'
import { Barcode } from './Barcode'
import { FillIn } from './FillIn'
import './SupplierCard.css'

// Printed supplier ID card, as the original report RPT_Kartica
// (docs/screens/suppliers/, second and third screenshots). 85 × 54 mm.

/**
 * One supplier ID card. A card with no data at all is a blank form with lines
 * to write on; on a filled card, missing fields are simply left empty (as in
 * the original).
 */
export function SupplierCard({ data }: { data: SupplierCardData }) {
  const company = useCompany()
  const isBlankForm = Object.values(data).every((v) => v.trim() === '')
  const field = (value: string, width: number) => (isBlankForm ? <FillIn value="" width={width} /> : value)
  return (
    <article className="supplier-card">
      <dl className="supplier-card__ids">
        <div>
          <dt>ID :</dt>
          <dd>
            {field(data.cardId, 5)}
          </dd>
        </div>
        <div>
          <dt>Matični</dt>
          <dd>
            {field(data.registrationNumber, 10)}
          </dd>
        </div>
        <div>
          <dt>Rešenj</dt>
          <dd>
            {field(data.decisionNumber, 10)}
          </dd>
        </div>
        <div>
          <dt>Tekući</dt>
          <dd>
            {field(data.bankAccount, 10)}
          </dd>
        </div>
      </dl>

      <div className="supplier-card__barcode">
        {data.cardCode && <Barcode value={data.cardCode} className="supplier-card__barcode-svg" />}
      </div>

      <p className="supplier-card__company" aria-hidden="true">
        {company.name}
      </p>

      <p className="supplier-card__name">
        {field(data.name, 16)}
      </p>

      <p className="supplier-card__place">
        {data.address && <span>{data.address}</span>}
        <span>
          {field(data.city, 12)}
        </span>
      </p>

      <p className="supplier-card__code">
        <span className="supplier-card__code-label">Šifra :</span>
        <span>
          {field(data.cardCode, 6)}
        </span>
      </p>
    </article>
  )
}
