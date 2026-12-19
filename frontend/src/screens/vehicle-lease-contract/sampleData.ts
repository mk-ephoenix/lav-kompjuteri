// UI preview (docs/screens/COMMON.md, "UI Previews"): an invented lessor and
// vehicle filled into the contract's blanks. No real people or vehicles.

export const SAMPLE_VEHICLE_LEASE = {
  /** Party 1, the lessor (zakupodavac). */
  lessor: 'Marko Uzorković, Primerna 12, Selo Primer, JMBG 0202980000000',
  /** Član 1: the vehicle. */
  kind: 'teretno',
  make: 'Primer',
  model: 'T-35',
  chassisNumber: 'XX0000000000000001',
  engineNumber: 'M000001',
  year: '2015',
  enginePower: '96 kW',
  displacement: '2287',
  bodyType: 'kombi',
  color: 'bela',
  plate: 'LO 000-AA',
  registration: 'SD 0000001',
  /** Član 3 */
  startDate: '01.01.2027',
  period: '1',
  endDate: '31.12.2027',
  /** "U Loznici, ___ godine." */
  signedOn: '15.12.2026',
  /** Signature block (left). */
  signature: 'Marko Uzorković',
}

export type VehicleLeaseField = keyof typeof SAMPLE_VEHICLE_LEASE
