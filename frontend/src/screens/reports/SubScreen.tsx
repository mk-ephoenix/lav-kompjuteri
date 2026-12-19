import type { ReactNode } from 'react'
import { PreviewNotice } from '../../components/PreviewNotice'
import { ScreenFooter, ScreenHeader, ToolbarButton } from '../../components/ScreenChrome'
import { BackArrowIcon } from '../../components/TileIcons'

// A summary report's sub-screen (docs/screens/reports/DESCRIPTION.md,
// "Summary reports"): the usual header with the button's label as title,
// Štampaj and Nazad (back to Izveštaji), then the report's bar and grid.

interface SubScreenProps {
  icon: ReactNode
  title: string
  onBack: () => void
  /** Štampaj in the header. */
  onPrint: () => void
  className?: string
  /** What is printed instead of the screen (usePrintJob's job). */
  printout?: ReactNode
  children: ReactNode
}

export function SubScreen({ icon, title, onBack, onPrint, className, printout, children }: SubScreenProps) {
  return (
    <div className={`screen reports reports-sub${className ? ` ${className}` : ''}`}>
      <ScreenHeader icon={icon} title={title}>
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon="🖨️" label="Štampaj" onClick={onPrint} />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>
      <PreviewNotice />
      <main className="screen__main reports-sub__main">{children}</main>
      <ScreenFooter />
      <section className="screen__print">{printout}</section>
    </div>
  )
}
