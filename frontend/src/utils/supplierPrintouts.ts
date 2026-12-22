import type { PurchaseContractData, SupplierCardData } from '../types/printouts'
import type { Supplier } from '../types/supplier'
import type { Company } from './company'
import { formatShortDate } from './formatDate'

/** A blank ID card: prints as a form to fill in by hand. */
export const EMPTY_CARD: SupplierCardData = {
  cardId: '',
  registrationNumber: '',
  decisionNumber: '',
  bankAccount: '',
  name: '',
  address: '',
  city: '',
  cardCode: '',
}

/** A blank contract: prints with lines where the seller's details go. */
export const EMPTY_CONTRACT: PurchaseContractData = {
  contractNumber: '',
  date: '',
  place: '',
  sellerName: '',
  sellerCity: '',
  sellerRegistrationNumber: '',
  taxYear: '',
  decisionNumber: '',
  bankAccount: '',
  fruit: '',
  harvestYear: '',
  quantity: '',
  buyerRepresentative: '',
}

/** Cards on one printed A4 sheet (2 columns × 4 rows). */
export const CARDS_PER_PAGE = 8

export function cardFromSupplier(s: Supplier, today = new Date()): SupplierCardData {
  return {
    // Not stored yet: the original printed a serial number here.
    cardId: '',
    registrationNumber: s.registrationNumber,
    decisionNumber: s.decisionNumber,
    bankAccount: s.bankAccount,
    name: s.name,
    address: s.address,
    city: s.city,
    cardCode: `${s.code}/${String(today.getFullYear()).slice(-2)}`,
  }
}

export function contractFromSupplier(s: Supplier, company: Company, today = new Date()): PurchaseContractData {
  const year = String(today.getFullYear())
  return {
    contractNumber: `${s.code}/${year}`,
    date: formatShortDate(today),
    place: company.contractPlace,
    sellerName: s.name,
    sellerCity: s.city || s.address,
    sellerRegistrationNumber: s.registrationNumber,
    taxYear: year,
    decisionNumber: s.decisionNumber,
    bankAccount: s.bankAccount,
    fruit: company.contractFruit,
    harvestYear: year,
    // Agreed per contract; left blank to fill in by hand.
    quantity: '',
    buyerRepresentative: company.director,
  }
}
