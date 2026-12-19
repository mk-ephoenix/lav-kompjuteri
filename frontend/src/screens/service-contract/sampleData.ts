// UI preview (docs/screens/COMMON.md, "UI Previews"): an invented service
// provider filled into the contract's blanks. No real people.

export const SAMPLE_SERVICE_CONTRACT = {
  /** "zaključen u Subotici dana" */
  date: '15.12.2026',
  /** Party 2, the service provider (pružalac usluga): name, address, ID. */
  provider: 'Petar Primerović, Selo Primer bb, JMBG 0101985000000',
  /** Član 2: the provider again. */
  article2: 'Petar Primerović',
  /** Član 3: the farmer who uses the company's vehicle. */
  article3: 'Petar Primerović',
  /** Član 4 */
  article4: 'Petar Primerović',
  /** Signature block (left). */
  signature: 'Petar Primerović',
}

export type ServiceContractField = keyof typeof SAMPLE_SERVICE_CONTRACT
