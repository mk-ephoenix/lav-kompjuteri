// UI preview (docs/screens/COMMON.md, "UI Previews"): invented values the
// form starts with, so the screen shows how a filled-in entry looks.

export interface ColdStorageLogDraft {
  /** "Smena" */
  shift: string
  /** "Broj radnog naloga" */
  workOrderNumber: string
  /** "Datum", "YYYY-MM-DD" */
  date: string
  /** "Vrsta zastoja" */
  downtimeType: string
  /** "Vreme, opis i razlozi zastoja" */
  downtimeDetails: string
}

export const SAMPLE_LOG: ColdStorageLogDraft = {
  shift: 'II',
  workOrderNumber: '27',
  date: '2026-12-18',
  downtimeType: 'Kvar kompresora komore 2',
  downtimeDetails:
    '08:40 – 09:25 kompresor 2 isključen zbog pregrevanja, zamenjen ventilator kondenzatora.\n' +
    '13:10 – 13:30 nestanak struje, rad nastavljen posle uključenja agregata.',
}

/** A row of `TREBOVANO IZ KOMORE` on the printout: goods taken from the cold room. */
export interface RequisitionRow {
  id: number
  /** "Vrsta sirovine-poluproizvoda" */
  fruitName: string
  /** "Količina (br.gajbica) /kg" */
  quantity: number
  /** "Redni br.palete/ Br.otkupnog lista": one entry per item taken. */
  references: string[]
}

/** Sample `TREBOVANO IZ KOMORE` rows; the real ones come from the work order's pallets (TODO: confirm). */
export const SAMPLE_REQUISITION: RequisitionRow[] = [
  { id: 1, fruitName: 'Sveža jagoda bez peteljke', quantity: 2204, references: ['SJ4', 'SJ4', 'SJ4', 'SJ5', 'SJ5'] },
  { id: 2, fruitName: 'Smrznuta malina Vilamet rolend', quantity: 846.5, references: ['MV12', 'MV13'] },
  { id: 3, fruitName: 'Kupina', quantity: 318, references: ['K7 / 9512', 'K7 / 9514', 'K8 / 9520'] },
]
