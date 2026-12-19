import { formatAmountInput } from '../../utils/formatNumber'
import { QUALITIES, SAMPLE_FRUITS, SAMPLE_PACKAGING, type PalletSheet, type Quality } from './sampleData'

// The form's values as typed (Paletni list (Presipanje)).

export interface SheetDraft {
  number: string
  date: string
  sourcePallets: string
  fruitId: number
  quality: Quality
  palletWeight: string
  gross: string
  boxId: number
  newBoxes: string
  usedBoxes: string
  bagId: number
  newBags: string
  usedBags: string
}

export const emptyDraft = (today: string): SheetDraft => ({
  number: '',
  date: today,
  sourcePallets: '',
  fruitId: SAMPLE_FRUITS[0].id,
  quality: QUALITIES[0],
  palletWeight: '0.00',
  gross: '0.00',
  boxId: SAMPLE_PACKAGING[0].id,
  newBoxes: '0',
  usedBoxes: '0',
  bagId: SAMPLE_PACKAGING[0].id,
  newBags: '0',
  usedBags: '0',
})

export const toDraft = (s: PalletSheet): SheetDraft => ({
  number: s.number,
  date: s.date,
  sourcePallets: s.sourcePallets,
  fruitId: s.fruitId,
  quality: s.quality,
  palletWeight: formatAmountInput(String(s.palletWeight)),
  gross: formatAmountInput(String(s.gross)),
  boxId: s.boxId,
  newBoxes: String(s.newBoxes),
  usedBoxes: String(s.usedBoxes),
  bagId: s.bagId,
  newBags: String(s.newBags),
  usedBags: String(s.usedBags),
})
