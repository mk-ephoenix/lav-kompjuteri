import type { Setting } from '../../types/app'
import { formatAmountInput, parseDecimal } from '../../utils/formatNumber'

// The "Podešavanje" tab's company settings (docs/screens/pallet-forming,
// "Tab Podešavanje"): stored in the app settings; a missing key = its default.

export type SettingKind = 'text' | 'number' | 'amount' | 'whole' | 'flag'

export interface SettingField {
  key: string
  label: string
  defaultValue: string
  kind: SettingKind
  /** Shown after the input ("%", "dana", "dinara"). */
  unit?: string
  maxLength: number
}

export const NUMBER_PREFIX_KEY = 'pallet.numberPrefix'
export const NUMBER_BY_FRUIT_KEY = 'pallet.numberByFruit'

export const SETTING_FIELDS: readonly SettingField[] = [
  { key: 'company.decisionNumber', label: 'Rešenje', defaultValue: '', kind: 'text', maxLength: 40 },
  { key: 'tax.rate', label: 'Poreska stopa', defaultValue: '8', kind: 'number', unit: '%', maxLength: 10 },
  { key: 'tax.companyRate', label: 'Poreska stopa firme', defaultValue: '10', kind: 'number', unit: '%', maxLength: 10 },
  { key: 'payment.days', label: 'Rok isplate', defaultValue: '60', kind: 'whole', unit: 'dana', maxLength: 5 },
  { key: 'crate.price1', label: 'Cena gajbe 1', defaultValue: '300', kind: 'amount', unit: 'dinara', maxLength: 15 },
  { key: 'crate.price2', label: 'Cena gajbe 2', defaultValue: '500', kind: 'amount', unit: 'dinara', maxLength: 15 },
  { key: NUMBER_PREFIX_KEY, label: 'Početni tekst u broju paletnog lista', defaultValue: 'SK', kind: 'text', maxLength: 10 },
  {
    key: 'purchasePoints.multiple',
    label: 'Postoji više otkupnih mesta (1ili 0)',
    defaultValue: '1',
    kind: 'flag',
    maxLength: 1,
  },
]

/** A setting's stored value, or `defaultValue` when it was never saved. */
export function settingValue(settings: readonly Setting[], key: string, defaultValue: string): string {
  return settings.find((s) => s.key === key)?.value ?? defaultValue
}

/** The form's text for a field: money with two decimals ("300" -> "300.00"). */
export function fieldText(field: SettingField, settings: readonly Setting[]): string {
  const value = settingValue(settings, field.key, field.defaultValue)
  return field.kind === 'amount' ? formatAmountInput(value) : value
}

/**
 * The value to store for each field, or the first problem in the order of the
 * fields. Text is trimmed; numbers are stored without thousands separators.
 */
export function valuesFromForm(texts: Readonly<Record<string, string>>): Record<string, string> | string {
  const values: Record<string, string> = {}
  for (const field of SETTING_FIELDS) {
    const text = (texts[field.key] ?? '').trim()
    switch (field.kind) {
      case 'text':
        values[field.key] = text
        break
      case 'whole':
        if (!/^\d+$/.test(text)) return `${field.label} mora biti ceo broj veći ili jednak nuli.`
        values[field.key] = String(Number(text))
        break
      case 'flag':
        if (text !== '1' && text !== '0') return 'Unesite 1 ili 0.'
        values[field.key] = text
        break
      default: {
        const value = text === '' && field.kind === 'amount' ? 0 : parseDecimal(text)
        if (value === null) return `${field.label} mora biti broj veći ili jednak nuli.`
        values[field.key] = field.kind === 'amount' ? value.toFixed(2) : String(value)
      }
    }
  }
  return values
}
