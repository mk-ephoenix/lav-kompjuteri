import type { ReactNode } from 'react'
import { SafeIcon } from '../../components/TileIcons'
import { ParamBubble, type BubbleReport, type ReportParams } from './ParamBubble'

// The Izveštaji menu: four large main report buttons in a rounded panel (with
// the chosen one's parameter bubble), and below them the Σ picture with the
// five summary report buttons (DESCRIPTION.md, "Layout").

export type MainReport = BubbleReport | 'supplier-balance'
export type SummaryReport = 'quantities' | 'values' | 'paid' | 'prices' | 'period'

const MAIN: readonly { id: MainReport; label: string; icon: ReactNode }[] = [
  { id: 'goods', label: 'Robni izveštaj', icon: '🍒' },
  { id: 'financial', label: 'Finansijski izveštaj', icon: <SafeIcon /> },
  { id: 'supplier-ledger', label: 'Kartica dobavljača', icon: '🪪' },
  { id: 'supplier-balance', label: 'Stanje dobavljača', icon: '🧑‍🌾' },
]

const SUMMARY: readonly { id: SummaryReport; label: string; icon: string }[] = [
  { id: 'quantities', label: 'Otkupljene količine po proizvodjačima i vrstama voća', icon: '⚖️' },
  { id: 'values', label: 'Otkupna vrednost po proizvodjačima i vrstama voća', icon: '🧾' },
  { id: 'paid', label: 'Isplaćeni iznosi po proizvodjačima i vrstama isplate', icon: '🪙' },
  { id: 'prices', label: 'Otkupljene količine po proizvodjačima i trenutnim cenama', icon: '📊' },
  { id: 'period', label: 'Otkupljene količine u periodu', icon: '📅' },
]

// Main buttons: height and gap (ReportsScreen.css), for pointing the bubble.
const BUTTON_HEIGHT = 58
const BUTTON_GAP = 26

interface ReportMenuProps {
  chosen: MainReport | null
  onChoose: (report: MainReport) => void
  onSummary: (report: SummaryReport) => void
  params: ReportParams
  onParamsChange: (params: ReportParams) => void
  onLookup: () => void
  /** The status line, shown under the main panel. */
  status: ReactNode
}

export function ReportMenu({ chosen, onChoose, onSummary, params, onParamsChange, onLookup, status }: ReportMenuProps) {
  const chosenIndex = MAIN.findIndex((r) => r.id === chosen)
  return (
    <>
      <section className="reports__main-panel" aria-label="Izveštaji">
        <div className="reports__main-buttons">
          {MAIN.map((r) => (
            <button
              key={r.id}
              type="button"
              className="reports__main-button"
              aria-pressed={chosen === r.id}
              onClick={() => onChoose(r.id)}
            >
              <span className="reports__main-icon" aria-hidden="true">
                {r.icon}
              </span>
              <span className="reports__main-label">{r.label}</span>
            </button>
          ))}
        </div>
        <div className="reports__bubble-area">
          {chosen !== null && chosen !== 'supplier-balance' && (
            <ParamBubble
              report={chosen}
              pointAt={chosenIndex * (BUTTON_HEIGHT + BUTTON_GAP) + BUTTON_HEIGHT / 2}
              params={params}
              onChange={onParamsChange}
              onLookup={onLookup}
            />
          )}
        </div>
      </section>

      <div className="reports__status">{status}</div>

      <section className="reports__summary" aria-label="Sumarni izveštaji">
        <div className="reports__sigma" aria-hidden="true">
          <span className="reports__sigma-mark">Σ</span>
          <span className="reports__sigma-formula">x+y=</span>
        </div>
        <ul className="reports__summary-list">
          {SUMMARY.map((r) => (
            <li key={r.id}>
              <span className="reports__summary-icon" aria-hidden="true">
                {r.icon}
              </span>
              <button type="button" className="reports__summary-button" onClick={() => onSummary(r.id)}>
                {r.label}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
