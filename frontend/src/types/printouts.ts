// Data printed on supplier documents. Every field is plain text; an empty
// string prints as a blank line to be filled in by hand, so the empty versions
// (EMPTY_CARD, EMPTY_CONTRACT in utils/supplierPrintouts.ts) are blank forms.

/** One supplier ID card ("Kartica", report RPT_Kartica). */
export interface SupplierCardData {
  /** "ID": card serial number. */
  cardId: string
  /** "Matični" */
  registrationNumber: string
  /** "Rešenj" */
  decisionNumber: string
  /** "Tekući" */
  bankAccount: string
  name: string
  address: string
  city: string
  /** "Šifra", e.g. "300075/26" (code/two-digit year); also encoded in the barcode. */
  cardCode: string
}

/** A purchase contract ("Ugovor o kupoprodaji voća"). The buyer is always the company. */
export interface PurchaseContractData {
  /** e.g. "300075/2026" */
  contractNumber: string
  /** e.g. "15.12.2026" */
  date: string
  /** Place of signing, locative case: "u Subotici". */
  place: string
  sellerName: string
  sellerCity: string
  sellerRegistrationNumber: string
  /** Year of the land-tax decision ("katastarski prihod za 2026. godinu"). */
  taxYear: string
  decisionNumber: string
  bankAccount: string
  /** "Naziv i opis voća", e.g. "Sveža malina i višnja". */
  fruit: string
  /** "roda 2026." */
  harvestYear: string
  /** "Orijentaciona količina" */
  quantity: string
  /** Who signs for the company (Kupac), e.g. its director. */
  buyerRepresentative: string
}
