import type { ReactNode } from 'react'
import './TileButton.css'

interface TileButtonProps {
  label: string
  icon?: ReactNode
  onClick?: () => void
  /** Called with true when the pointer enters or focus arrives, false when it leaves. */
  onHoverChange?: (hovered: boolean) => void
}

/** Orange gradient shortcut button used on the home screen. */
export function TileButton({ label, icon, onClick, onHoverChange }: TileButtonProps) {
  return (
    <button
      type="button"
      className="tile-button"
      onClick={onClick}
      onMouseEnter={() => onHoverChange?.(true)}
      onMouseLeave={() => onHoverChange?.(false)}
      onFocus={() => onHoverChange?.(true)}
      onBlur={() => onHoverChange?.(false)}
    >
      {icon && (
        <span className="tile-button__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="tile-button__label">{label}</span>
    </button>
  )
}
