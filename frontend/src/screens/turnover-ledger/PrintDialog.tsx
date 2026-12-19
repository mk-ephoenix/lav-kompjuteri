import { useEffect, useId, useState, type FormEvent } from 'react'
import { DateField } from '../../components/DateField'
import { StatusLine, type Status } from '../../components/ScreenChrome'
import { BackArrowIcon } from '../../components/TileIcons'
import { parseIsoDate, toIsoDate } from '../../utils/formatDate'

// "Selekcija parametara za štampanje KEPU knjige": the period of the KEP
// printout, asked over the screen before printing. Escape = Nazad.

interface PrintDialogProps {
  /** Stampa with a valid period ("YYYY-MM-DD", both included). */
  onPrint: (from: string, to: string) => void
  onClose: () => void
}

export function PrintDialog({ onPrint, onClose }: PrintDialogProps) {
  // 1 January of the current year to today.
  const [to, setTo] = useState(() => toIsoDate(new Date()))
  const [from, setFrom] = useState(() => `${to.slice(0, 4)}-01-01`)
  const [status, setStatus] = useState<Status | null>(null)
  const ids = { from: useId(), to: useId() }

  useEffect(() => {
    document.getElementById(ids.from)?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ids.from, onClose])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!parseIsoDate(from) || !parseIsoDate(to)) setStatus({ kind: 'error', text: 'Unesite ispravan datum.' })
    else if (from > to) setStatus({ kind: 'error', text: 'Datum od ne može biti posle datuma do.' })
    else onPrint(from, to)
  }

  return (
    <div className="kep-dialog" role="presentation">
      <form
        className="kep-dialog__box"
        role="dialog"
        aria-modal="true"
        aria-label="Selekcija parametara za štampanje KEPU knjige"
        onSubmit={submit}
      >
        <fieldset>
          <legend>Selekcija parametara za štampanje KEPU knjige</legend>
          <div className="kep-dialog__dates">
            <label htmlFor={ids.from}>Od datuma</label>
            <DateField id={ids.from} value={from} onChange={setFrom} />
            <label htmlFor={ids.to}>Do datuma</label>
            <DateField id={ids.to} value={to} onChange={setTo} />
          </div>
          <StatusLine status={status} />
          <div className="kep-dialog__buttons">
            <button type="submit">
              Stampa <span aria-hidden="true">🖨️</span>
            </button>
            <button type="button" onClick={onClose}>
              Nazad{' '}
              <span className="kep-dialog__back" aria-hidden="true">
                <BackArrowIcon />
              </span>
            </button>
          </div>
        </fieldset>
      </form>
    </div>
  )
}
