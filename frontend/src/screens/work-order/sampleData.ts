// UI preview (docs/screens/COMMON.md, "UI Previews"): invented sample rows for
// the Radni nalog screen, so it can be looked at before it has bindings.

/** `Tip radnog naloga` options; the old app showed Zamrzavanje and Otprema. TODO: the full list. */
export const WORK_ORDER_TYPES = ['Zamrzavanje', 'Otprema', 'Presipanje', 'Sortiranje'] as const

export interface NamedItem {
  id: number
  name: string
}

/** `Ambalaža` dropdown (Ambalaža). */
export const SAMPLE_PACKAGING: NamedItem[] = [
  { id: 3, name: 'Kartonska kutija' },
  { id: 5, name: 'Gajbica plastična 0,5 kg' },
  { id: 7, name: 'Kartonska kutija 10 kg' },
  { id: 9, name: 'PVC kesa 10 kg' },
  { id: 14, name: 'Paleta EUR' },
]

/** `Artikli` dropdown (Voće). */
export const SAMPLE_FRUITS: NamedItem[] = [
  { id: 1, name: 'Brkati' },
  { id: 2, name: 'Sveža jagoda bez peteljke' },
  { id: 3, name: 'Malina' },
  { id: 4, name: 'Kupina' },
  { id: 5, name: 'Višnja' },
]

/** Tab Ambalaza: packaging used on the order. */
export interface PackagingLine {
  id: number
  packagingId: number
  packagingName: string
  quantity: number
}

/** Tab Rad: work done on the order. */
export interface LaborLine {
  id: number
  workers: number
  hourlyRate: number
  hours: number
  totalHours: number
}

/** Tab Ucinci: what the order produced. */
export interface OutputLine {
  id: number
  fruitId: number
  fruitName: string
  quantity: number
}

export interface WorkOrder {
  number: number
  /** YYYY-MM-DD */
  startDate: string
  endDate: string
  type: string
  description: string
  packaging: PackagingLine[]
  labor: LaborLine[]
  outputs: OutputLine[]
}

/** Newest first, as the list shows them. */
export const SAMPLE_WORK_ORDERS: WorkOrder[] = [
  {
    number: 7,
    startDate: '2026-08-14',
    endDate: '2026-08-15',
    type: 'Presipanje',
    description: 'Presipanje kupine u kese od 10 kg (PR4, PR5).',
    packaging: [
      { id: 71, packagingId: 9, packagingName: 'PVC kesa 10 kg', quantity: 164 },
      { id: 72, packagingId: 7, packagingName: 'Kartonska kutija 10 kg', quantity: 86 },
      { id: 73, packagingId: 14, packagingName: 'Paleta EUR', quantity: 2 },
    ],
    labor: [
      { id: 74, workers: 4, hourlyRate: 450, hours: 8, totalHours: 32 },
      { id: 75, workers: 2, hourlyRate: 520, hours: 3.5, totalHours: 7 },
    ],
    outputs: [
      { id: 76, fruitId: 4, fruitName: 'Kupina', quantity: 905.3 },
    ],
  },
  {
    number: 6,
    startDate: '2026-07-20',
    endDate: '2026-07-20',
    type: 'Otprema',
    description: 'Utovar maline za kupca, otpremnica 102.',
    packaging: [{ id: 61, packagingId: 14, packagingName: 'Paleta EUR', quantity: 18 }],
    labor: [{ id: 62, workers: 3, hourlyRate: 450, hours: 2, totalHours: 6 }],
    outputs: [
      { id: 63, fruitId: 3, fruitName: 'Malina', quantity: 12450 },
      { id: 64, fruitId: 2, fruitName: 'Sveža jagoda bez peteljke', quantity: 3200.5 },
    ],
  },
  {
    number: 5,
    startDate: '2026-07-01',
    endDate: '2026-07-03',
    type: 'Zamrzavanje',
    description: 'Tunel 2, malina i višnja.',
    packaging: [
      { id: 51, packagingId: 5, packagingName: 'Gajbica plastična 0,5 kg', quantity: 1200 },
      { id: 52, packagingId: 3, packagingName: 'Kartonska kutija', quantity: 240 },
    ],
    labor: [
      { id: 53, workers: 6, hourlyRate: 400, hours: 10, totalHours: 60 },
      { id: 54, workers: 6, hourlyRate: 400, hours: 9, totalHours: 54 },
      { id: 55, workers: 1, hourlyRate: 650, hours: 24, totalHours: 24 },
    ],
    outputs: [
      { id: 56, fruitId: 3, fruitName: 'Malina', quantity: 8420.75 },
      { id: 57, fruitId: 5, fruitName: 'Višnja', quantity: 2105 },
    ],
  },
  {
    number: 4,
    startDate: '2026-06-11',
    endDate: '2026-06-12',
    type: 'Sortiranje',
    description: '',
    packaging: [],
    labor: [{ id: 41, workers: 8, hourlyRate: 380, hours: 6, totalHours: 48 }],
    outputs: [],
  },
  {
    number: 3,
    startDate: '2026-06-02',
    endDate: '2026-06-05',
    type: 'Zamrzavanje',
    description: 'Jagoda, tunel 1.',
    packaging: [{ id: 31, packagingId: 7, packagingName: 'Kartonska kutija 10 kg', quantity: 310 }],
    labor: [{ id: 32, workers: 5, hourlyRate: 380, hours: 12, totalHours: 60 }],
    outputs: [{ id: 33, fruitId: 2, fruitName: 'Sveža jagoda bez peteljke', quantity: 3104 }],
  },
  {
    number: 1,
    startDate: '2025-06-12',
    endDate: '2025-06-12',
    type: 'Otprema',
    description: 'Prvi radni nalog.',
    packaging: [],
    labor: [],
    outputs: [],
  },
]
