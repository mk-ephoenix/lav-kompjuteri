import type { Setting } from '../types/app'

// The company's details, shown on the screens and printed documents. Stored
// in the app settings (`company.<field>`) and edited on Podaci o firmi
// (docs/screens/company), so every client has its own; nothing is hard-coded.

export interface Company {
  /** Full name on documents ("Z.A. FRUIT d.o.o."). */
  name: string
  /** Short name in the module screens' header ("Z.A. FRUIT"). */
  shortName: string
  /** Site/location label under the short name on module screens. */
  site: string
  street: string
  /** Postal code and city ("14000 Valjevo"). */
  address: string
  registrationNumber: string
  taxId: string
  bankAccount: string
  /** Telefon/fax on documents (dispatch notes, invoices, work orders). */
  phone: string
  /** Activity code and name on documents ("Delatnost:"). */
  activityCode: string
  /** Line under the company name on reports. */
  activity: string
  director: string
  /** Where contracts are signed, in the locative case ("u Subotici"). */
  contractPlace: string
  /** "Naziv i opis voća" in purchase contracts; the harvest year is added after it. */
  contractFruit: string
  /**
   * The company's "Rešenje" after its PIB on reports and documents. Edited on
   * Formiranje paleta → Podešavanje (`company.decisionNumber`), not on Podaci o firmi.
   */
  decisionNumber: string
  /**
   * Crate prices for the purchase contract (Ugovor o otkupu, `Član 4`):
   * `Cena gajbe 1` / `2` on Formiranje paleta → Podešavanje (`crate.price1` /
   * `crate.price2`), as stored ("300"); '' = not saved, the contract then uses
   * the settings' defaults.
   */
  cratePrice1: string
  cratePrice2: string
}

export interface CompanyField {
  id: keyof Company
  label: string
  maxLength: number
  /** Shown under the field. */
  hint?: string
}

/** The form's fields, in order (docs/screens/company). */
export const COMPANY_FIELDS: readonly CompanyField[] = [
  { id: 'name', label: 'Naziv firme', maxLength: 60, hint: 'Na dokumentima i početnom ekranu.' },
  { id: 'shortName', label: 'Kratak naziv', maxLength: 30, hint: 'U zaglavlju ekrana.' },
  { id: 'site', label: 'Lokacija', maxLength: 30, hint: 'U zaglavlju ekrana, ispod kratkog naziva.' },
  { id: 'street', label: 'Ulica i broj', maxLength: 60 },
  { id: 'address', label: 'Poštanski broj i mesto', maxLength: 60 },
  { id: 'phone', label: 'Telefon/fax', maxLength: 40 },
  { id: 'registrationNumber', label: 'Matični broj', maxLength: 13 },
  { id: 'taxId', label: 'PIB', maxLength: 9 },
  { id: 'bankAccount', label: 'Tekući račun', maxLength: 25 },
  { id: 'activityCode', label: 'Delatnost', maxLength: 80, hint: 'Šifra i naziv, npr. 1039 Ostala prerada i konzervisanje voća i povrća.' },
  { id: 'activity', label: 'Opis delatnosti', maxLength: 80, hint: 'Red ispod naziva firme na izveštajima.' },
  { id: 'director', label: 'Direktor', maxLength: 50 },
  { id: 'contractPlace', label: 'Mesto zaključenja ugovora', maxLength: 40, hint: 'U lokativu, bez „u” (ugovor piše „u Subotici”): Subotici.' },
  { id: 'contractFruit', label: 'Voće u ugovoru o otkupu', maxLength: 60, hint: 'Naziv i opis voća; godina berbe se dodaje.' },
]

/** Settings keys of the fields that aren't `company.<field>`. */
const OTHER_KEYS: Partial<Record<keyof Company, string>> = { cratePrice1: 'crate.price1', cratePrice2: 'crate.price2' }

export const settingKey = (id: keyof Company) => OTHER_KEYS[id] ?? `company.${id}`

/** Every field read from the settings: the form's, plus the ones edited on Formiranje paleta → Podešavanje. */
const ALL_IDS: readonly (keyof Company)[] = [
  ...COMPANY_FIELDS.map((f) => f.id),
  'decisionNumber',
  'cratePrice1',
  'cratePrice2',
]

export const EMPTY_COMPANY: Company = Object.fromEntries(ALL_IDS.map((id) => [id, ''])) as unknown as Company

/** The company as stored in the settings; a missing key is ''. */
export function companyFromSettings(settings: readonly Setting[]): Company
/** With `all` false: only the fields `settings` has. */
export function companyFromSettings(settings: readonly Setting[], all: false): Partial<Company>
export function companyFromSettings(settings: readonly Setting[], all = true): Partial<Company> {
  const values = new Map(settings.map((s) => [s.key, s.value]))
  const ids = all ? ALL_IDS : ALL_IDS.filter((id) => values.has(settingKey(id)))
  return Object.fromEntries(ids.map((id) => [id, values.get(settingKey(id)) ?? '']))
}
