import type { ReactNode } from 'react'
import { useCompany } from '../hooks/useCompany'
import './DocumentHeader.css'

// The header of the company's documents (dispatch note, invoice, work order,
// cold storage log), as in the old printouts: the company's details in bold top
// left and, on documents for a customer, a rounded box with the customer.
// Reports use CompanyBlock (CompanyReport.tsx) instead.

interface DocumentCompanyBlockProps {
  /** `, rešenje:` after the PIB (work order, cold storage log). */
  withDecision?: boolean
  /** The `Tekući račun:` line (not on the cold storage log). */
  withBankAccount?: boolean
}

/** Company name, street and town, phone, PIB, activity, bank account. */
export function DocumentCompanyBlock({ withDecision = false, withBankAccount = true }: DocumentCompanyBlockProps) {
  const company = useCompany()
  return (
    <div className="document-company">
      <p className="document-company__name">{company.name}</p>
      <p>
        {company.street}, {company.address}
      </p>
      <p>Telefon/fax: {company.phone}</p>
      <p>
        PIB:{company.taxId}
        {withDecision && `, rešenje:${company.decisionNumber}`}
      </p>
      <p>Delatnost:{company.activityCode}</p>
      {withBankAccount && <p>Tekući račun:{company.bankAccount}</p>}
    </div>
  )
}

interface PartyBoxProps {
  /** Small italic label, e.g. `Kupac:`. */
  label: string
  name: string
  address: string
  /** Under a rule: `PIB: <pib>`. */
  taxId: string
}

/** The rounded box with the customer, top right of a document. */
export function PartyBox({ label, name, address, taxId }: PartyBoxProps) {
  return (
    <div className="document-party">
      <p className="document-party__label">{label}</p>
      <p className="document-party__name">{name}</p>
      <p className="document-party__address">{address}</p>
      <p className="document-party__tax">PIB: {taxId}</p>
    </div>
  )
}

/** Company block left, an optional box or lines right. */
export function DocumentTop({ children, company }: { children?: ReactNode; company?: ReactNode }) {
  return (
    <header className="document-top">
      {company ?? <DocumentCompanyBlock />}
      {children}
    </header>
  )
}

/** Signature lines with their captions under them, e.g. `(viljuškarista)`. */
export function SignatureLine({ caption, label }: { caption?: string; label?: string }) {
  return (
    <div className="document-sign">
      {label && <span className="document-sign__label">{label}</span>}
      <span className="document-sign__line" />
      {caption && <span className="document-sign__caption">{caption}</span>}
    </div>
  )
}
