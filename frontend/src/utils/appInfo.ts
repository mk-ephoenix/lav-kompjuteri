// App and company details shown on the screens and printed documents.
// Hard-coded for now: the specs want the version taken from the running app
// and the company from settings; both move to config/backend later.

export const APP_VERSION = '2.3.94.1'

export const COMPANY = {
  name: 'Z.A. FRUIT d.o.o.',
  shortName: 'Z.A. FRUIT',
  /** Site/location label under the logo on module screens. */
  site: 'Caric',
  address: '14000 Valjevo',
  street: 'Branka Miljkovica 8/A',
  registrationNumber: '17283898',
  director: 'Aleksandar Cupic',
  /** Where purchase contracts are signed, in the locative case as the contract uses it ("u Subotici"). */
  contractPlace: 'Subotici',
  /** "Naziv i opis voća" in purchase contracts; the harvest year is added after it. */
  contractFruit: 'Sveža malina i višnja',
}
