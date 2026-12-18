// UI preview (feature/ui-previews): invented tax rates for the Poreske stope
// screen. Replaced by Go bindings when the screen is implemented.

/** The tax letter of a rate (the radio buttons on the form). */
export type TaxLetter = 'A' | 'G' | 'D' | 'Đ' | 'E'

export interface TaxRate {
  id: number
  /** "Tarifa": the tariff number. */
  tariff: number
  /** "Opis" on the form, "Naziv artikla" in the grid. */
  description: string
  /** "Poreska stopa", percent. */
  rate: number
  /** "Stopa za poljoprivrednika", percent. */
  farmerRate: number
  letter: TaxLetter
}

export const SAMPLE_TAX_RATES: TaxRate[] = [
  { id: 1, tariff: 1, description: 'Opšta stopa PDV', rate: 20, farmerRate: 0, letter: 'Đ' },
  { id: 2, tariff: 2, description: 'Posebna stopa PDV – voće', rate: 10, farmerRate: 8, letter: 'E' },
  { id: 3, tariff: 3, description: 'Oslobođeno poreza – izvoz', rate: 0, farmerRate: 0, letter: 'G' },
  { id: 4, tariff: 4, description: 'Poljoprivrednik nije u sistemu PDV-a', rate: 0, farmerRate: 8, letter: 'A' },
  { id: 5, tariff: 12, description: 'Posebna stopa PDV – ambalaža', rate: 10, farmerRate: 0, letter: 'E' },
  { id: 6, tariff: 7, description: 'Stara tarifa (ne koristi se)', rate: 18, farmerRate: 5, letter: 'D' },
  { id: 7, tariff: 25, description: 'Opšta stopa PDV – usluge hlađenja', rate: 20, farmerRate: 0, letter: 'Đ' },
]
