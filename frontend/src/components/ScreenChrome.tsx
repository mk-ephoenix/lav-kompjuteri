// Building blocks shared by the module screens (Dobavljači, Ambalaža, …).
// Styles: ScreenChrome.css (classes screen__*). The screen's root element
// gets className="screen …" so the shared print rules apply.
import type { MouseEvent, ReactNode } from 'react'
import { APP_VERSION, COMPANY } from '../utils/appInfo'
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
  return (
    <header className="screen__header">
      <div className="screen__brand">
        <span className="screen__avatar" aria-hidden="true">
          {icon}
        </span>
        <div>
          <p className="screen__company">{COMPANY.shortName}</p>
          <p className="screen__site">{COMPANY.site}</p>
        </div>
      </div>
      <h1 className="screen__title">{title}</h1>
      {children}
    </header>
  )
}

export function ScreenFooter() {
  return (
    <footer className="screen__footer">
      <span>Copyright R-Soft</span>
      <span>Version {APP_VERSION}</span>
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
  return (
    <button
      type="button"
      className="screen__tool"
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
      {label}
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
