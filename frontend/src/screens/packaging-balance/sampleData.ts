// UI preview (feature/ui-previews): invented suppliers, packaging and
// packaging movements for the Ambalaža - pregled screen. Replaced by Go
// bindings when the screen is implemented. No real people.

export interface BalanceSupplier {
  code: string
  name: string
  address: string
  city: string
  /** "Br.reš:" on the Kartica ambalaže; '' when the supplier has none. */
  decisionNumber: string
}

/** One packaging line of a document: crates issued to / received from a supplier. */
export interface PackagingMovement {
  id: number
  supplierCode: string
  /** "Dok.": the receipt note or packaging document number. */
  document: string
  /** YYYY-MM-DD */
  date: string
  packagingName: string
  newIssued: number
  newReceived: number
  oldIssued: number
  oldReceived: number
}

/** One row of "Ambalaza zbirno stanje": a supplier's totals for one packaging. */
export interface PackagingSummaryRow {
  rowNumber: number
  supplierCode: string
  supplierName: string
  packagingName: string
  issued: number
  received: number
}

export const SAMPLE_SUPPLIERS: BalanceSupplier[] = [
  { code: '1', name: 'PETROVIĆ JOVAN', address: 'VOĆARSKA 12', city: 'Bresnica', decisionNumber: '' },
  { code: '2', name: 'NIKOLIĆ DRAGANA', address: 'ŠUMSKA BB', city: 'Gornji Do', decisionNumber: '' },
  { code: '4', name: 'STOJANOVIĆ MILAN', address: 'KRUŠKOVAC 7', city: 'Bresnica', decisionNumber: '352-118/2024' },
  { code: '5', name: 'ĐORĐEVIĆ RADA', address: 'LIVADE 3', city: 'Malinovo', decisionNumber: '' },
  { code: '7', name: 'JOVANOVIĆ ŽARKO', address: 'BRDSKA 41', city: 'Gornji Do', decisionNumber: '' },
  { code: '11', name: 'MARKOVIĆ SNEŽANA', address: 'POTOČNA 5', city: 'Višnjica', decisionNumber: '' },
  { code: '13', name: 'ILIĆ BRANKO', address: 'GLAVNA 118', city: 'Malinovo', decisionNumber: '' },
  { code: '20', name: 'ČOLIĆ VESNA', address: 'ZADRUŽNA 9', city: 'Višnjica', decisionNumber: '' },
  { code: '26', name: 'TOMIĆ DEJAN', address: 'VOĆNJAK 2', city: 'Bresnica', decisionNumber: '' },
  { code: '31', name: 'LUKIĆ MIRJANA', address: 'POLJSKA 15A', city: 'Gornji Do', decisionNumber: '' },
  { code: '57', name: 'RADIĆ STEVAN', address: 'KESTENOVA 4', city: 'Malinovo', decisionNumber: '352-047/2025' },
  { code: '300', name: 'POLJOPRIVREDNA ZADRUGA JAGODA', address: 'INDUSTRIJSKA 1', city: 'Višnjica', decisionNumber: '352-009/2023' },
]

export const SAMPLE_PACKAGING: string[] = [
  'Gajba 6/1',
  'Gajba 12/1',
  'Kartonska kutija',
  'Drvena gajbica',
  'Gajba 4/1',
  'Gajbe 3/1 - za organsku',
  'Frižider gajba',
]

export const SAMPLE_PURCHASE_POINTS: string[] = ['Centralni magacin', 'Otkup Bresnica', 'Otkup Malinovo']

let nextId = 1
const move = (
  supplierCode: string,
  document: string,
  date: string,
  packagingName: string,
  [newIssued, newReceived, oldIssued = 0, oldReceived = 0]: [number, number, number?, number?],
): PackagingMovement => ({
  id: nextId++,
  supplierCode,
  document,
  date,
  packagingName,
  newIssued,
  newReceived,
  oldIssued,
  oldReceived,
})

export const SAMPLE_MOVEMENTS: PackagingMovement[] = [
  move('1', '9524/15', '2026-10-10', 'Gajba 6/1', [1, 2]),
  move('1', '9524/15', '2026-10-10', 'Gajba 6/1', [5, 5]),
  move('1', '9524/15', '2026-10-10', 'Gajba 12/1', [4, 4]),
  move('1', '9524/15', '2026-10-10', 'Drvena gajbica', [72, 72]),
  move('1', '9601/2', '2026-10-22', 'Gajba 6/1', [40, 12, 3, 0]),
  move('1', 'I-14', '2026-11-03', 'Kartonska kutija', [120, 0]),
  move('2', '9530/1', '2026-10-12', 'Gajba 12/1', [30, 28]),
  move('2', 'P-3', '2026-11-15', 'Gajba 12/1', [0, 2, 0, 6]),
  move('4', '9533/15', '2026-10-13', 'Gajba 4/1', [15, 0]),
  move('4', '9540/15', '2026-10-14', 'Gajba 4/1', [0, 15]),
  move('4', '9541/15', '2026-10-14', 'Gajbe 3/1 - za organsku', [8, 3, 0, 1]),
  move('5', 'I-9', '2026-09-28', 'Frižider gajba', [200, 0]),
  move('5', '9512/2', '2026-10-02', 'Frižider gajba', [0, 185, 0, 0]),
  move('7', '9555/1', '2026-10-18', 'Drvena gajbica', [60, 48, 10, 12]),
  move('11', '9560/15', '2026-10-19', 'Gajba 6/1', [24, 24]),
  move('11', 'P-7', '2026-12-01', 'Gajba 6/1', [0, 0, 0, 4]),
  move('13', '9577/2', '2026-10-25', 'Kartonska kutija', [300, 260]),
  move('20', 'I-21', '2026-11-20', 'Gajba 12/1', [50, 0]),
  move('26', '9590/1', '2026-11-02', 'Gajba 4/1', [12, 12]),
  move('57', '9599/15', '2026-11-05', 'Gajba 6/1', [1250, 1180, 40, 35]),
  move('300', 'I-30', '2026-12-10', 'Gajba 12/1', [2400, 0]),
  move('300', '9640/1', '2026-12-12', 'Gajba 12/1', [0, 2210, 0, 150]),
]

/** Opening balances ("Početno stanje") already entered, per supplier code. */
export const SAMPLE_OPENING: Record<string, Partial<Record<string, [number, number, number, number]>>> = {
  '1': { 'Gajba 6/1': [20, 0, 0, 0], 'Drvena gajbica': [5, 0, 2, 0] },
  '4': { 'Gajba 4/1': [10, 0, 0, 0] },
  '57': { 'Gajba 6/1': [150, 20, 12, 0], 'Kartonska kutija': [40, 0, 0, 0] },
}

/** "Ambalaza zbirno stanje": the movements summed per supplier and packaging, by supplier code. */
export const SAMPLE_SUMMARY: PackagingSummaryRow[] = (() => {
  const sums = new Map<string, PackagingSummaryRow>()
  for (const m of SAMPLE_MOVEMENTS) {
    const key = `${m.supplierCode}\u0000${m.packagingName}`
    const supplier = SAMPLE_SUPPLIERS.find((s) => s.code === m.supplierCode)
    const row = sums.get(key) ?? {
      rowNumber: 0,
      supplierCode: m.supplierCode,
      supplierName: supplier?.name ?? '',
      packagingName: m.packagingName,
      issued: 0,
      received: 0,
    }
    row.issued += m.newIssued + m.oldIssued
    row.received += m.newReceived + m.oldReceived
    sums.set(key, row)
  }
  return [...sums.values()]
    .sort((a, b) => Number(a.supplierCode) - Number(b.supplierCode) || a.packagingName.localeCompare(b.packagingName, 'sr'))
    .map((row, i) => ({ ...row, rowNumber: i + 1 }))
})()
