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
