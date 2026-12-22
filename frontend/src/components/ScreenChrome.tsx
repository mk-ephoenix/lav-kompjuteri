// Building blocks shared by the module screens (Dobavljači, Ambalaža, …).
// Styles: ScreenChrome.css (classes screen__*). The screen's root element
// gets className="screen …" so the shared print rules apply.
import type { MouseEvent, ReactNode } from 'react'
import { useAppVersion } from '../hooks/useAppVersion'
import { useCompany } from '../hooks/useCompany'
import './ScreenChrome.css'

export type Status = { kind: 'info' | 'error'; text: string }

interface ScreenHeaderProps {
  /** Picture left of the company name (emoji or SVG). */
  icon: ReactNode
  title: string
  /** Toolbar buttons (ToolbarButton) and anything positioned in the header, e.g. a menu. */
  children: ReactNode
}

export function ScreenHeader({ icon, title, children }: ScreenHeaderProps) {
  const company = useCompany()
  return (
    <header className="screen__header">
      <div className="screen__brand">
        <span className="screen__avatar" aria-hidden="true">
          {icon}
        </span>
        <div>
          <p className="screen__company">{company.shortName}</p>
          <p className="screen__site">{company.site}</p>
        </div>
      </div>
      <h1 className="screen__title">{title}</h1>
      {children}
    </header>
  )
}

export function ScreenFooter() {
  const version = useAppVersion()
  return (
    <footer className="screen__footer">
      <span>Copyright R-Soft</span>
      <span>Version {version}</span>
    </footer>
  )
}

interface ToolbarButtonProps {
  icon: ReactNode
  label: string
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void
  disabled?: boolean
  /** Set when the button opens a menu: whether it is open. */
  expanded?: boolean
}

export function ToolbarButton({ icon, label, onClick, disabled, expanded }: ToolbarButtonProps) {
  // Two lines, as in the old app: the first word, then the rest
  // ("Štampaj" / "prijemni list"), so the toolbar fits next to the title.
  const space = label.indexOf(' ')
  const lines = space < 0 ? [label] : [label.slice(0, space), label.slice(space + 1)]
  return (
    <button
      type="button"
      className="screen__tool"
      // The label is split into two lines below; keep its name in one piece.
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      aria-expanded={expanded}
      aria-haspopup={expanded === undefined ? undefined : 'true'}
      // While its menu is open, keep the menu's outside-click handler from
      // closing it first, so this click closes it instead of reopening it.
      onPointerDown={expanded ? (e) => e.stopPropagation() : undefined}
    >
      <span className="screen__tool-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="screen__tool-label">
        {lines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </span>
    </button>
  )
}

interface ActionButtonProps {
  icon: string
  label: string
  onClick?: () => void
  type?: 'button' | 'submit'
  primary?: boolean
  danger?: boolean
  disabled?: boolean
}

export function ActionButton({ icon, label, onClick, type = 'button', primary, danger, disabled }: ActionButtonProps) {
  const variant = primary ? ' screen__action--primary' : danger ? ' screen__action--danger' : ''
  return (
    <button type={type} className={`screen__action${variant}`} onClick={onClick} disabled={disabled}>
      <span className="screen__action-icon" aria-hidden="true">
        {icon}
      </span>
      {label}
    </button>
  )
}

/** Result of the last action, next to the Novi/Snimi/Briši buttons. */
export function StatusLine({ status }: { status: Status | null }) {
  return (
    <p
      className={`screen__status${status?.kind === 'error' ? ' screen__status--error' : ''}`}
      aria-live={status?.kind === 'error' ? 'assertive' : 'polite'}
    >
      {status?.text}
    </p>
  )
}

interface ScreenGridProps {
  loadState: 'loading' | 'ready' | 'error'
  /** Shown when loading failed, e.g. "Ambalaža nije učitana." */
  errorText: string
  onRetry: () => void
  /** The DataGrid, rendered once the list has loaded. */
  children: ReactNode
}

/** The grid area: `Učitavanje…`, the load error with `Pokušaj ponovo`, or the grid. */
export function ScreenGrid({ loadState, errorText, onRetry, children }: ScreenGridProps) {
  return (
    <div className="screen__grid">
      {loadState === 'loading' && <p className="screen__grid-state">Učitavanje…</p>}
      {loadState === 'error' && (
        <div className="screen__grid-state" role="alert">
          <p>{errorText}</p>
          <button type="button" onClick={onRetry}>
            Pokušaj ponovo
          </button>
        </div>
      )}
      {loadState === 'ready' && children}
    </div>
  )
}

/** One column of a printed list. */
export interface PrintColumn<T> {
  label: string
  value: (row: T) => string
  /** Right-aligned (numbers such as weights and amounts). */
  numeric?: boolean
}

interface PrintedListProps<T> {
  /** Shown in the rounded box above the table, e.g. "Ambalaža". */
  title: string
  columns: PrintColumn<T>[]
  rows: T[]
  getKey: (row: T) => string
  /** Lets a screen give the printout its own page rule (e.g. landscape). */
  className?: string
}

/**
 * A list report (docs/screens/COMMON.md, "Printing"): title, table, and the
 * closing row `*** Kraj izveštaja ***` that every report ends with.
 * Not for documents such as cards or contracts.
 */
export function PrintedList<T>({ title, columns, rows, getKey, className }: PrintedListProps<T>) {
  return (
    <div className={className}>
      <h2 className="screen__print-title">{title}</h2>
      <table className="screen__print-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.label}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={getKey(row)}>
              {columns.map((c) => (
                <td key={c.label} className={c.numeric ? 'screen__num' : undefined}>
                  {c.value(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="screen__print-end">
            <td colSpan={columns.length}>*** Kraj izveštaja ***</td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
