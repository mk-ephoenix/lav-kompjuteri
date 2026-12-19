// UI preview (docs/screens/COMMON.md, "UI Previews"): an invented company
// (the otkupljivač) and crops filled into the contract's blanks. No real
// companies or people.

/** Rows of the two tables (Član 1 and Član 7), as in the old document. */
export const TABLE_ROWS = [1, 2, 3, 4, 5] as const

export const SAMPLE_PURCHASE_CONTRACT = {
  number: '12/2026',
  /** "Zaključen dana ___ godine u ___" */
  date: '15.12.2026',
  place: 'Valjevu',
  /** Party 2: "Preduzeće", Mesto, Adresa, PIB, "koga zastupa". */
  company: 'Primer Agro d.o.o.',
  city: 'Selo Primer',
  address: 'Voćarska 7',
  taxId: '100000001',
  representative: 'Jovan Uzorković, direktor',
  /** Član 1: Kultura / Orijentaciona količina. */
  crop1: 'Malina',
  quantity1: '40.000 kg',
  crop2: 'Višnja',
  quantity2: '25.000 kg',
  crop3: 'Kupina',
  quantity3: '8.000 kg',
  crop4: '',
  quantity4: '',
  crop5: '',
  quantity5: '',
  /** Član 7: Kultura / Nadoknada po kg. */
  feeCrop1: 'Malina',
  fee1: '5,00 din',
  feeCrop2: 'Višnja',
  fee2: '3,00 din',
  feeCrop3: 'Kupina',
  fee3: '4,00 din',
  feeCrop4: '',
  fee4: '',
  feeCrop5: '',
  fee5: '',
  /** Signature block (left): who signs for the otkupljivač. */
  signature: 'Jovan Uzorković',
}

export type PurchaseContractField = keyof typeof SAMPLE_PURCHASE_CONTRACT
