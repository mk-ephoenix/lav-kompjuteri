import './MoveButton.css'

// "Dodaj" (→) / "Skini" (←) between two grids, which move the selected row
// from one grid to the other (Zamrzavanje, Formiranje paleta). The tooltip
// sits on a wrapper, because a disabled button shows no tooltip.

interface MoveButtonProps {
  direction: 'add' | 'remove'
  label: string
  onClick: () => void
  disabled?: boolean
  /** Why the button is disabled, e.g. "Najpre snimite zamrzavanje." */
  title?: string
}

export function MoveButton({ direction, label, onClick, disabled, title }: MoveButtonProps) {
  return (
    <span className="move-button" title={title}>
      <button type="button" className="screen__action move-button__button" onClick={onClick} disabled={disabled}>
        <span className="screen__action-icon" aria-hidden="true">
          {direction === 'add' ? '➡' : '⬅'}
        </span>
        {label}
      </button>
    </span>
  )
}
