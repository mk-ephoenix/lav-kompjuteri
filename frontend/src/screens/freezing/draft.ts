import type { Freezing } from '../../types/freezing'
import { parseIsoDate } from '../../utils/formatDate'
import { parseSignedDecimal } from '../../utils/formatNumber'
import { completeTime, isValidTime } from '../../utils/timeInput'

// The Zamrzavanje form's contents and how they become a Freezing
// (docs/screens/freezing/DESCRIPTION.md, "Snimi checks").

/**
 * Form contents: every field as typed (numbers stay text while typing).
 * `offDateInvalid`: "Datum iskljucenja" holds a typed date that isn't valid
 * (offDate is "" then, like an empty field).
 */
export type FreezingDraft = Omit<{ [K in keyof Freezing]: string }, 'id'> & { offDateInvalid: boolean }

type TimeField = 'onTime' | 'offTime' | 'thawStart' | 'thawEnd'
type TemperatureField =
  | 'onTemperature'
  | 'offTemperature'
  | 'goodsTemperature1'
  | 'goodsTemperature2'
  | 'goodsTemperature3'
  | 'thawTemperature'

/** Time fields with the name their message uses, in the order they are checked. */
const TIMES: readonly [TimeField, string][] = [
  ['onTime', 'Vreme uključenja'],
  ['offTime', 'Vreme isključenja'],
  ['thawStart', 'Početak otapanja'],
  ['thawEnd', 'Završetak otapanja'],
]

/** Temperature fields with the label their message uses ("<label> mora biti broj."). */
const TEMPERATURES: readonly [TemperatureField, string][] = [
  ['onTemperature', 'Temperatura ukljucenja'],
  ['offTemperature', 'Temperatura iskljucenja'],
  ['goodsTemperature1', 'Temperatura robe 1'],
  ['goodsTemperature2', 'Temperatura robe 2'],
  ['goodsTemperature3', 'Temperatura robe 3'],
  ['thawTemperature', 'Temperatura otapanja'],
]

/** A temperature as the form shows it: two decimals, "-18.00". */
export const temperatureText = (value: number) => (value || 0).toFixed(2)

/** A new freezing: switched on `today`, temperatures 0.00; the number is proposed later. */
export const freshDraft = (today: string): FreezingDraft => ({
  number: '',
  tunnel: '',
  onDate: today,
  onTime: '',
  onTemperature: '0.00',
  onPerson: '',
  offDate: '',
  offDateInvalid: false,
  offTime: '',
  offTemperature: '0.00',
  offPerson: '',
  goodsTemperature1: '0.00',
  goodsTemperature2: '0.00',
  goodsTemperature3: '0.00',
  thawStart: '',
  thawEnd: '',
  thawTemperature: '0.00',
  thawOnPerson: '',
  thawOffPerson: '',
})

export const draftFrom = (f: Freezing): FreezingDraft => ({
  number: String(f.number),
  tunnel: f.tunnel,
  onDate: f.onDate,
  onTime: f.onTime,
  onTemperature: temperatureText(f.onTemperature),
  onPerson: f.onPerson,
  offDate: f.offDate,
  offDateInvalid: false,
  offTime: f.offTime,
  offTemperature: temperatureText(f.offTemperature),
  offPerson: f.offPerson,
  goodsTemperature1: temperatureText(f.goodsTemperature1),
  goodsTemperature2: temperatureText(f.goodsTemperature2),
  goodsTemperature3: temperatureText(f.goodsTemperature3),
  thawStart: f.thawStart,
  thawEnd: f.thawEnd,
  thawTemperature: temperatureText(f.thawTemperature),
  thawOnPerson: f.thawOnPerson,
  thawOffPerson: f.thawOffPerson,
})

/** A temperature field: empty = 0; null if it isn't a number. */
const temperatureOf = (text: string) => {
  if (text.trim() === '') return 0
  const value = parseSignedDecimal(text)
  return value === null ? null : Math.round(value * 100) / 100
}

/**
 * The freezing to save, or the first problem, in the order of the spec
 * (the same rules and texts as backend/freezing.go, so Go's checks come
 * first even though the temperatures are only checked here).
 * `others` are the stored freezings, for the unique number.
 */
export function freezingFromDraft(d: FreezingDraft, editing: Freezing | null, others: readonly Freezing[]): Freezing | string {
  const tunnel = d.tunnel.trim()
  if (tunnel === '') return 'Unesite broj tunela.'
  const numberText = d.number.trim()
  const number = /^\d{1,9}$/.test(numberText) ? Number(numberText) : 0
  if (number <= 0) return 'Broj zamrzavanja mora biti ceo broj veći od nule.'
  if (others.some((f) => f.number === number && f.id !== editing?.id)) return `Zamrzavanje sa brojem ${number} već postoji.`
  if (!parseIsoDate(d.onDate)) return 'Unesite ispravan datum uključenja.'
  if (d.offDateInvalid || (d.offDate !== '' && !parseIsoDate(d.offDate))) return 'Unesite ispravan datum isključenja.'
  if (d.offDate !== '' && d.offDate < d.onDate) return 'Datum isključenja ne može biti pre datuma uključenja.'

  const times = {} as Record<TimeField, string>
  for (const [field, name] of TIMES) {
    // Enter saves before the field's own blur, so complete it here too.
    const time = completeTime(d[field]).trim()
    if (!isValidTime(time)) return `${name} mora biti u obliku hh:mm.`
    times[field] = time
  }

  const temperatures = {} as Record<TemperatureField, number>
  for (const [field, label] of TEMPERATURES) {
    const value = temperatureOf(d[field])
    if (value === null) return `${label} mora biti broj.`
    temperatures[field] = value
  }

  return {
    id: editing?.id ?? 0,
    number,
    tunnel,
    onDate: d.onDate,
    offDate: d.offDate,
    onPerson: d.onPerson.trim(),
    offPerson: d.offPerson.trim(),
    thawOnPerson: d.thawOnPerson.trim(),
    thawOffPerson: d.thawOffPerson.trim(),
    ...times,
    ...temperatures,
  }
}
