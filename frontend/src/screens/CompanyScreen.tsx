import { useState, type FormEvent } from 'react'
import { listSettings, saveSetting } from '../api/app'
import { TextField } from '../components/FormFields'
import {
  ActionButton,
  ScreenFooter,
  ScreenGrid,
  ScreenHeader,
  StatusLine,
  ToolbarButton,
  type Status,
} from '../components/ScreenChrome'
import { BackArrowIcon } from '../components/TileIcons'
import { setCompany } from '../hooks/useCompany'
import { useLoadedList } from '../hooks/useLoadedList'
import { errorMessage, SAVE_FAILED } from '../hooks/useRecordList'
import type { Setting } from '../types/app'
import { COMPANY_FIELDS, companyFromSettings, settingKey, type Company } from '../utils/company'
import './CompanyScreen.css'

// Spec: docs/screens/company/DESCRIPTION.md. The company's details for the
// headers and printed documents, stored in the app settings.

const LOAD_FAILED = 'Podaci o firmi nisu učitani.'

export function CompanyScreen({ onBack }: { onBack: () => void }) {
  const settings = useLoadedList(listSettings, 0, LOAD_FAILED)
  const [status, setStatus] = useState<Status | null>(null)
  return (
    <div className="screen company">
      <ScreenHeader icon="🏢" title="Podaci o firmi">
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>

      <main className="screen__main company__main">
        <ScreenGrid loadState={settings.loadState} errorText={settings.errorText} onRetry={settings.retry}>
          <CompanyForm settings={settings.items} status={status} setStatus={setStatus} />
        </ScreenGrid>
      </main>

      <ScreenFooter />
    </div>
  )
}

interface CompanyFormProps {
  settings: readonly Setting[]
  status: Status | null
  setStatus: (status: Status | null) => void
}

/** Mounted once the settings have loaded, so it starts with the stored values. */
function CompanyForm({ settings, status, setStatus }: CompanyFormProps) {
  const [draft, setDraft] = useState<Company>(() => companyFromSettings(settings))
  const [saving, setSaving] = useState(false)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (saving) return
    const company: Company = { ...draft, ...Object.fromEntries(COMPANY_FIELDS.map((f) => [f.id, draft[f.id].trim()])) }
    if (company.name === '') {
      setStatus({ kind: 'error', text: 'Unesite naziv firme.' })
      return
    }
    setSaving(true)
    // Saved one by one; whatever was stored before an error is used at once.
    const saved: Setting[] = []
    try {
      for (const f of COMPANY_FIELDS) saved.push(await saveSetting(settingKey(f.id), company[f.id]))
      setDraft(company)
      setStatus({ kind: 'info', text: 'Podaci o firmi su sačuvani.' })
    } catch (err) {
      setStatus({ kind: 'error', text: errorMessage(err, SAVE_FAILED) })
    } finally {
      // Only what was stored now; the rest keeps what the app already shows.
      if (saved.length > 0) setCompany(companyFromSettings(saved, false))
      setSaving(false)
    }
  }

  return (
    <form className="company__form" aria-label="Podaci o firmi" onSubmit={(e) => void save(e)}>
      <div className="company__fields">
        {COMPANY_FIELDS.map((f) => (
          <div key={f.id} className="company__field">
            <TextField
              label={f.label}
              value={draft[f.id]}
              onChange={(text) => setDraft((d) => ({ ...d, [f.id]: text }))}
              maxLength={f.maxLength}
              inputMode={f.id === 'registrationNumber' || f.id === 'taxId' ? 'numeric' : undefined}
            />
            {f.hint && <p className="company__hint">{f.hint}</p>}
          </div>
        ))}
      </div>
      <div className="company__actions">
        <ActionButton icon="✔" label="Snimi" type="submit" primary disabled={saving} />
        <StatusLine status={status} />
      </div>
    </form>
  )
}
