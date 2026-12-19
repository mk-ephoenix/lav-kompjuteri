import { formatPrintDate } from '../../utils/formatDate'
import { formatDecimal, parseSignedDecimal } from '../../utils/formatNumber'
import type { FreezingDraft } from './draft'

// "Evidencija zamrzavanja" (docs/screens/freezing, "Generated Documents &
// Printouts"): one freezing on A4 landscape (the `freezing` page rule in
// FreezingScreen.css), with the boxes Uključenje, Isključenje and Otapanje.
// Printed from the form's contents, so an unsaved freezing prints too.

const GOODS = ['goodsTemperature1', 'goodsTemperature2', 'goodsTemperature3'] as const

const EMPTY_DATE = '__.__.____'
const EMPTY_TIME = '__:__'

const dateText = (iso: string) => (iso === '' ? EMPTY_DATE : formatPrintDate(iso))
const timeText = (time: string) => (time.trim() === '' ? EMPTY_TIME : time)
/** "-18.00"; what isn't a number prints as typed. */
const temperatureText = (text: string) => {
  if (text.trim() === '') return formatDecimal(0)
  const value = parseSignedDecimal(text)
  return value === null ? text : formatDecimal(value || 0)
}

function Row({ label, children }: { label: string; children: string }) {
  return (
    <div className="freezing-printout__row">
      <span>{label}</span>
      <span className="freezing-printout__value">{children}</span>
    </div>
  )
}

function Temperature({ label, value }: { label: string; value: string }) {
  return (
    <div className="freezing-printout__row freezing-printout__row--gap">
      <span>{label}</span>
      <span className="freezing-printout__value freezing-printout__temperature">
        <span>{temperatureText(value)}</span>
        <span>C°</span>
      </span>
    </div>
  )
}

/** A signature line with the name in brackets under it. */
function Signature({ label, name }: { label: string; name: string }) {
  return (
    <div className="freezing-printout__signature">
      <span>{label}</span>
      <span className="freezing-printout__line" />
      <span className="freezing-printout__name">({name.trim()})</span>
    </div>
  )
}

export function FreezingPrintout({ draft }: { draft: FreezingDraft }) {
  return (
    <div className="freezing-printout">
      <h2 className="freezing-printout__title">
        Evidencija zamrzavanja broj {draft.number.trim()} za dan: {dateText(draft.onDate)} i tunel {draft.tunnel.trim()}
      </h2>

      <div className="freezing-printout__boxes">
        <section className="freezing-printout__box">
          <h3>Uključenje</h3>
          <div className="freezing-printout__body">
            <Row label="Datum uključenja">{dateText(draft.onDate)}</Row>
            <Row label="Vreme uključenja">{timeText(draft.onTime)}</Row>
            <Temperature label="Temperatura" value={draft.onTemperature} />
            <Signature label="Uključio" name={draft.onPerson} />
          </div>
        </section>

        <section className="freezing-printout__box">
          <h3>Isključenje</h3>
          <div className="freezing-printout__body">
            <Row label="Datum isključenja">{dateText(draft.offDate)}</Row>
            <Row label="Vreme isključenja">{timeText(draft.offTime)}</Row>
            <Temperature label="Temperatura" value={draft.offTemperature} />
            <Signature label="Isključio" name={draft.offPerson} />
            <div className="freezing-printout__goods">
              <span>Temp. robe [ C°]</span>
              {GOODS.map((field) => (
                <span key={field} className="freezing-printout__value">
                  {temperatureText(draft[field])}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="freezing-printout__box freezing-printout__box--wide">
          <h3>Otapanje</h3>
          <div className="freezing-printout__body freezing-printout__thaw">
            <div>
              <Row label="Početak">{timeText(draft.thawStart)}</Row>
              <Row label="Završetak">{timeText(draft.thawEnd)}</Row>
              <Temperature label="Temperatura" value={draft.thawTemperature} />
            </div>
            <div>
              <Signature label="Uključio" name={draft.thawOnPerson} />
              <Signature label="Isključio" name={draft.thawOffPerson} />
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
