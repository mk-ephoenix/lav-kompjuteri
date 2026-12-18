import type { ReactNode } from 'react'
import { PreviewNotice } from '../../components/PreviewNotice'
import { ScreenFooter, ScreenHeader, ToolbarButton } from '../../components/ScreenChrome'
import { BackArrowIcon } from '../../components/TileIcons'
import './ContractPaper.css'

// Shared by the three contract screens (Ugovori menu: service-contract,
// vehicle-lease-contract, purchase-contract). The old app opened each
// contract as a report preview whose blank fields could be typed into
// before printing; here the contract is shown as white A4 pages with
// inline inputs in place of the blanks. Štampaj prints those pages as filled
// in (ContractPaper.css, @media print).
// TODO: move to components/ when the contracts are implemented.

interface ContractFrameProps {
  title: string
  /** The pages: elements with className "contract-paper__page". */
  children: ReactNode
  onBack: () => void
}

/** Header (Štampaj, Nazad), preview notice, hint, the pages, footer. */
export function ContractFrame({ title, children, onBack }: ContractFrameProps) {
  return (
    <div className="screen contract-paper">
      <ScreenHeader icon="📝" title={title}>
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton
            icon="🖨️"
            label="Štampaj"
            onClick={() => window.print()}
          />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>
      <PreviewNotice />

      <div className="contract-paper__bar">
        <p className="contract-paper__hint">Podatke upišite direktno u ugovor; štampaju se zajedno sa njim.</p>
      </div>

      <main className="contract-paper__desk">{children}</main>

      <ScreenFooter />
    </div>
  )
}

interface BlankProps {
  value: string
  onChange: (value: string) => void
  /** Width in em. */
  width: number
  label: string
  /** On a line of its own (fills the width given). */
  block?: boolean
}

/** A blank of the printed contract that can be typed into. */
export function Blank({ value, onChange, width, label, block }: BlankProps) {
  return (
    <input
      className={`contract-paper__blank${block ? ' contract-paper__blank--block' : ''}`}
      style={{ width: `${width}em` }}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      maxLength={120}
      autoComplete="off"
    />
  )
}

/** "Član n." with its paragraphs. */
export function Article({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="contract-paper__article">
      <h3>{title}</h3>
      {children}
    </section>
  )
}

/** The two signature blocks at the end of a contract. */
export function Signatures({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="contract-paper__signatures">
      <div>{left}</div>
      <div>{right}</div>
    </div>
  )
}
