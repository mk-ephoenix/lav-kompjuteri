// UI preview (docs/screens/COMMON.md, "UI Previews"): invented sample rows for
// the Sledljivost screen, so it can be looked at before it has bindings.
// No real people: names, codes and numbers are made up.

/** A frozen pallet that went into a pallet sheet (Presipanje). */
export interface TracedPallet {
  /** Pallet sheet number from Formiranje paleta, e.g. "SJ1". */
  pallet: string
  /** YYYY-MM-DD, the day the pallet was formed. */
  date: string
}

/** A supplier whose receipt-note item is on a traced pallet. */
export interface TracedProducer {
  pallet: string
  supplierCode: string
  name: string
  /** Receipt note number ("BROJ OL"), e.g. "9524/2". */
  receiptNoteNumber: string
  /** YYYY-MM-DD, the receipt note's date. */
  date: string
}

/** What the PROIZVOĐAČ box shows (from Dobavljači). */
export interface ProducerDetails {
  code: string
  name: string
  address: string
  city: string
  decisionNumber: string
  registrationNumber: string
  bankAccount: string
  taxId: string
  phone: string
}

/** The pallet sheet number the preview starts with. */
export const SAMPLE_SHEET_NUMBER = 'PR3'

export const SAMPLE_PALLETS: TracedPallet[] = [
  { pallet: 'SJ1', date: '2026-06-02' },
  { pallet: 'SJ4', date: '2026-06-05' },
  { pallet: 'SJ12', date: '2026-06-11' },
  { pallet: 'MA3', date: '2026-07-01' },
  { pallet: 'KU7', date: '2026-07-19' },
]

export const SAMPLE_PRODUCERS: TracedProducer[] = [
  { pallet: 'SJ1', supplierCode: '57', name: 'Zoran Petković', receiptNoteNumber: '95', date: '2026-06-01' },
  { pallet: 'SJ1', supplierCode: '1203', name: 'Gordana Ilić', receiptNoteNumber: '9524/2', date: '2026-06-01' },
  { pallet: 'SJ1', supplierCode: '300084', name: 'Poljoprivredna zadruga Sloga', receiptNoteNumber: '9526/1', date: '2026-06-02' },
  { pallet: 'SJ4', supplierCode: '57', name: 'Zoran Petković', receiptNoteNumber: '9531/2', date: '2026-06-04' },
  { pallet: 'SJ4', supplierCode: '842', name: 'Đorđe Šarčević', receiptNoteNumber: '9533/1', date: '2026-06-05' },
  { pallet: 'SJ12', supplierCode: '15', name: 'Ana Čolić', receiptNoteNumber: '9560/3', date: '2026-06-10' },
  { pallet: 'MA3', supplierCode: '1203', name: 'Gordana Ilić', receiptNoteNumber: '9602/2', date: '2026-06-30' },
  { pallet: 'MA3', supplierCode: '471', name: 'Imanje Ravnica', receiptNoteNumber: '9604/1', date: '2026-07-01' },
  { pallet: 'MA3', supplierCode: '842', name: 'Đorđe Šarčević', receiptNoteNumber: '9605/1', date: '2026-07-01' },
  { pallet: 'MA3', supplierCode: '15', name: 'Ana Čolić', receiptNoteNumber: '9606/3', date: '2026-07-01' },
  // KU7 has no producers: an empty pallet, so the grid shows "Nema podataka.".
]

export const SAMPLE_PRODUCER_DETAILS: ProducerDetails[] = [
  {
    code: '57',
    name: 'Zoran Petković',
    address: 'Vinogradska 14',
    city: 'Palić',
    decisionNumber: '320-01-118/2024',
    registrationNumber: '0101985710023',
    bankAccount: '160-0000000123456-78',
    taxId: '',
    phone: '064 111 2233',
  },
  {
    code: '1203',
    name: 'Gordana Ilić',
    address: 'Salaš 52',
    city: 'Bajmok',
    decisionNumber: '320-01-204/2025',
    registrationNumber: '1503979785012',
    bankAccount: '205-0000000987654-32',
    taxId: '',
    phone: '063 555 0101',
  },
  {
    code: '300084',
    name: 'Poljoprivredna zadruga Sloga',
    address: 'Zadružna 1',
    city: 'Čantavir',
    decisionNumber: '',
    registrationNumber: '08123456',
    bankAccount: '310-0000000456789-01',
    taxId: '100123456',
    phone: '024 700 800',
  },
  {
    code: '842',
    name: 'Đorđe Šarčević',
    address: 'Bački put 7',
    city: 'Subotica',
    decisionNumber: '320-01-077/2023',
    registrationNumber: '2207990780035',
    bankAccount: '',
    taxId: '',
    phone: '',
  },
  {
    code: '15',
    name: 'Ana Čolić',
    address: 'Lipa 3',
    city: 'Mala Bosna',
    decisionNumber: '320-01-310/2026',
    registrationNumber: '0912988715047',
    bankAccount: '170-0000000246810-12',
    taxId: '',
    phone: '065 909 1122',
  },
  {
    code: '471',
    name: 'Imanje Ravnica',
    address: 'Atar bb',
    city: 'Tavankut',
    decisionNumber: '',
    registrationNumber: '21456789',
    bankAccount: '330-0000000135791-11',
    taxId: '109876543',
    phone: '024 455 667',
  },
]
