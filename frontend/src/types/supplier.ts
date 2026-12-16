/** A supplier (dobavljač): a farmer or company we buy fruit from. */
export interface Supplier {
  /** "Šifra": unique supplier code, digits only. */
  code: string
  /** "Ime": person's full name or company name. */
  name: string
  address: string
  city: string
  phone: string
  /** "Matični broj": personal ID (JMBG, 13 digits) or company number (8 digits). */
  registrationNumber: string
  /** "Rešenje" / "Broj rešenja": decision (registration ruling) number. */
  decisionNumber: string
  /** "Tekući račun": bank account number. */
  bankAccount: string
  /** "PIB": tax id (9 digits), companies only. */
  taxId: string
  /** "BPG": farm registration number (broj poljoprivrednog gazdinstva, 12 digits). */
  farmId: string
  /** "Sabirno mesto": collection point number, 0 = none. Not editable on the suppliers screen. */
  collectionPoint: number
}
