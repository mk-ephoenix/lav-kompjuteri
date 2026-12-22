import { useState, type FormEvent } from 'react'
import { saveSetting } from '../../api/app'
import { TextField } from '../../components/FormFields'
import { ActionButton, ScreenGrid, StatusLine, type Status } from '../../components/ScreenChrome'
import type { LoadedList } from '../../hooks/useLoadedList'
import { errorMessage, SAVE_FAILED } from '../../hooks/useRecordList'
import { setCompany } from '../../hooks/useCompany'
import type { Setting } from '../../types/app'
import { companyFromSettings } from '../../utils/company'
import { fieldText, SETTING_FIELDS, valuesFromForm } from './settings'

// Tab "Podešavanje": company settings in one centered column, saved with Snimi.

export const SETTINGS_FAILED = 'Podešavanja nisu učitana.'

interface SettingsTabProps {
  settings: LoadedList<Setting>
  status: Status | null
  setStatus: (status: Status | null) => void
}

export function SettingsTab({ settings, status, setStatus }: SettingsTabProps) {
  return (
    <div className="pallet-forming__settings">
      <ScreenGrid loadState={settings.loadState} errorText={settings.errorText} onRetry={settings.retry}>
        <SettingsForm settings={settings} status={status} setStatus={setStatus} />
      </ScreenGrid>
    </div>
  )
}

/** Mounted once the settings have loaded, so it starts with the stored values. */
function SettingsForm({ settings, status, setStatus }: SettingsTabProps) {
  const [texts, setTexts] = useState<Record<string, string>>(() =>
    Object.fromEntries(SETTING_FIELDS.map((f) => [f.key, fieldText(f, settings.items)])),
  )
  const [saving, setSaving] = useState(false)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (saving) return
    const values = valuesFromForm(texts)
    if (typeof values === 'string') {
      setStatus({ kind: 'error', text: values })
      return
    }
    setSaving(true)
    // Saved one by one: whatever was stored before an error is used at once
    // (e.g. the number prefix), and the error is shown.
    const saved: Setting[] = []
    try {
      for (const field of SETTING_FIELDS) saved.push(await saveSetting(field.key, values[field.key]))
      setTexts(Object.fromEntries(SETTING_FIELDS.map((f) => [f.key, fieldText(f, saved)])))
      setStatus({ kind: 'info', text: 'Podešavanja su sačuvana.' })
    } catch (err) {
      setStatus({ kind: 'error', text: errorMessage(err, SAVE_FAILED) })
    } finally {
      if (saved.length > 0) {
        settings.update((items) => [...items.filter((s) => !saved.some((x) => x.key === s.key)), ...saved])
        // Reports and documents print the company's Rešenje (hooks/useCompany).
        setCompany(companyFromSettings(saved, false))
      }
      setSaving(false)
    }
  }

  return (
    <form className="pallet-forming__settings-form" aria-label="Podešavanje" onSubmit={(e) => void save(e)}>
      <div className="pallet-forming__settings-fields">
        {SETTING_FIELDS.map((f) => {
          const value = texts[f.key] ?? ''
          const unit = f.kind === 'flag' ? (value.trim() === '1' ? 'DA' : value.trim() === '0' ? 'NE' : '') : (f.unit ?? '')
          return (
            <TextField
              key={f.key}
              label={f.label}
              value={value}
              onChange={(text) => setTexts((t) => ({ ...t, [f.key]: text }))}
              className={f.kind === 'text' && f.maxLength > 10 ? 'pallet-forming__setting--wide' : undefined}
              numeric={f.kind === 'number' || f.kind === 'whole' || f.kind === 'flag'}
              inputMode={f.kind === 'whole' || f.kind === 'flag' ? 'numeric' : f.kind === 'number' ? 'decimal' : undefined}
              amount={f.kind === 'amount'}
              maxLength={f.maxLength}
              after={
                <span className="pallet-forming__unit" aria-hidden="true">
                  {unit}
                </span>
              }
            />
          )
        })}
      </div>
      <div className="pallet-forming__settings-actions">
        <ActionButton icon="✔" label="Snimi" type="submit" primary disabled={saving} />
        <StatusLine status={status} />
      </div>
    </form>
  )
}
