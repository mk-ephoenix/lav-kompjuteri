import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { GridColumn } from '../components/DataGrid'
import { LookupDialog } from '../components/LookupDialog'
import { PreviewNotice } from '../components/PreviewNotice'
import { ScreenFooter, ScreenHeader, StatusLine, ToolbarButton, type Status } from '../components/ScreenChrome'
import { BackArrowIcon } from '../components/TileIcons'
import { usePrintJob } from '../hooks/usePrintJob'
import { parseIsoDate, toIsoDate } from '../utils/formatDate'
import type { ReportParams } from './reports/ParamBubble'
import { PeriodQuantitiesScreen } from './reports/PeriodQuantitiesScreen'
import { PivotScreen } from './reports/PivotScreen'
import { defaultPeriod, PERIOD_ERROR, PREVIEW_STATUS } from './reports/preview'
import { PriceQuantitiesScreen } from './reports/PriceQuantitiesScreen'
import { ReportMenu, type MainReport, type SummaryReport } from './reports/ReportMenu'
import { findSupplier, PURCHASE_POINTS, SUPPLIERS, type SampleSupplier } from './reports/sampleData'
import { BalancePrintout, FinancialPrintout, GoodsPrintout, SupplierLedgerPrintout } from './reports/MainPrintouts'
import { PaidPrintout, PivotPrintout } from './reports/SummaryPrintouts'
import './ReportsScreen.css'

// Spec: docs/screens/reports/DESCRIPTION.md and the screenshots next to it.
// UI PREVIEW (COMMON.md, "UI Previews"): layout only, sample rows from
// reports/sampleData.ts; printing and loading show "Još nije urađeno.",
// except the summary printouts, which print the sample rows to show their look.
// A menu of reports: main reports with a parameter bubble, printed with
// Štampaj; summary reports open a sub-screen in the same window.

/** Ids of the home menu's Izveštaji entries this screen can open with. */
type MenuReportId =
  | 'goods-report'
  | 'financial-report'
  | 'supplier-ledger'
  | 'supplier-balance'
  | 'purchased-quantity'
  | 'purchased-value'
  | 'paid-to-date'
  | 'quantities-by-price'

/** The summary printouts a menu entry prints at once (all purchase points, all suppliers, all time). */
type SummaryPrintout = 'kg' | 'value' | 'paid'

const MENU_REPORTS: Record<MenuReportId, MainReport | 'prices' | SummaryPrintout> = {
  'goods-report': 'goods',
  'financial-report': 'financial',
  'supplier-ledger': 'supplier-ledger',
  'supplier-balance': 'supplier-balance',
  'purchased-quantity': 'kg',
  'purchased-value': 'value',
  'paid-to-date': 'paid',
  'quantities-by-price': 'prices',
}

const MAIN_REPORTS: readonly string[] = ['goods', 'financial', 'supplier-ledger', 'supplier-balance']
const isMain = (r: string): r is MainReport => MAIN_REPORTS.includes(r)
const isPrintout = (r: string): r is SummaryPrintout => r === 'kg' || r === 'value' || r === 'paid'

function summaryPrintout(report: SummaryPrintout): ReactNode {
  return report === 'paid' ? <PaidPrintout /> : <PivotPrintout measure={report} purchasePointId={null} />
}

type View = 'menu' | Exclude<SummaryReport, 'paid'>

const SUPPLIER_COLUMNS: GridColumn<SampleSupplier>[] = [
  { id: 'code', label: 'Šifra', width: 70, value: (s) => s.code },
  { id: 'name', label: 'Ime i prezime', width: 220, value: (s) => s.name },
  { id: 'address', label: 'Adresa', width: 160, value: (s) => s.address },
  { id: 'city', label: 'Mesto', width: 120, value: (s) => s.city },
]

function initialParams(): ReportParams {
  const period = defaultPeriod(toIsoDate(new Date()))
  return {
    periods: { goods: period, financial: period, 'supplier-ledger': period },
    kind: 'farmers',
    purchasePointId: PURCHASE_POINTS[0].id,
    supplierCode: '',
  }
}

interface ReportsScreenProps {
  onBack: () => void
  /**
   * A home menu entry (e.g. `goods-report`, `purchased-quantity`): opens the
   * screen with that report chosen or its sub-screen open. Read when the
   * screen mounts.
   */
  initialReport?: string
}

export function ReportsScreen({ onBack, initialReport }: ReportsScreenProps) {
  const start = initialReport && initialReport in MENU_REPORTS ? MENU_REPORTS[initialReport as MenuReportId] : null
  const [view, setView] = useState<View>(() => (start === 'prices' ? 'prices' : 'menu'))
  const [chosen, setChosen] = useState<MainReport | null>(() => (start && isMain(start) ? start : null))
  const [params, setParams] = useState(initialParams)
  const [status, setStatus] = useState<Status | null>(null)
  const [lookupOpen, setLookupOpen] = useState(false)
  const [printJob, print] = usePrintJob<ReactNode>()

  // A Sumarni izveštaj menu entry prints its report straight away, and closing
  // the print preview goes back home: the user never opened Izveštaji. In a
  // timeout: print() flushes a render, which React doesn't allow while it is
  // running effects (cleared on StrictMode's re-run).
  const startPrintout = start && isPrintout(start) ? start : null
  const onBackRef = useRef(onBack)
  useEffect(() => {
    onBackRef.current = onBack
  }, [onBack])
  useEffect(() => {
    if (!startPrintout) return
    const goHome = () => onBackRef.current()
    const timer = setTimeout(() => {
      window.addEventListener('afterprint', goHome, { once: true })
      print(summaryPrintout(startPrintout))
    }, 0)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('afterprint', goHome)
    }
  }, [startPrintout, print])
  const closeLookup = useCallback(() => setLookupOpen(false), [])
  const backToMenu = useCallback(() => setView('menu'), [])

  if (view === 'quantities') return <PivotScreen measure="kg" onBack={backToMenu} />
  if (view === 'values') return <PivotScreen measure="value" onBack={backToMenu} />
  // Opened from the top menu: Nazad goes home, the user never opened Izveštaji.
  if (view === 'prices') return <PriceQuantitiesScreen onBack={start === 'prices' ? onBack : backToMenu} />
  if (view === 'period') return <PeriodQuantitiesScreen onBack={backToMenu} />

  const choose = (report: MainReport) => {
    setChosen(report)
    setStatus(null)
  }

  const openSummary = (report: SummaryReport) => {
    if (report === 'paid') {
      // No sub-screen: prints at once (UI preview: the sample rows).
      setStatus(null)
      print(summaryPrintout('paid'))
    } else {
      setView(report)
    }
  }

  // UI preview: the chosen report prints the sample rows.
  const printChosen = () => {
    if (!chosen) {
      setStatus(PREVIEW_STATUS)
      return
    }
    if (chosen === 'supplier-balance') {
      setStatus(null)
      print(<BalancePrintout />)
      return
    }
    const period = params.periods[chosen]
    if (!parseIsoDate(period.from) || !parseIsoDate(period.to)) {
      setStatus({ kind: 'error', text: 'Unesite ispravan datum.' })
      return
    }
    if (period.from > period.to) {
      setStatus(PERIOD_ERROR)
      return
    }
    if (chosen === 'goods') {
      setStatus(null)
      print(<GoodsPrintout {...period} kind={params.kind} purchasePointId={params.purchasePointId} />)
    } else if (chosen === 'financial') {
      setStatus(null)
      print(<FinancialPrintout {...period} />)
    } else {
      const supplier = findSupplier(params.supplierCode)
      if (!supplier) {
        setStatus({ kind: 'error', text: 'Izaberite dobavljača.' })
        return
      }
      setStatus(null)
      print(<SupplierLedgerPrintout {...period} supplierCode={supplier.code} />)
    }
  }

  return (
    <div className="screen reports">
      <ScreenHeader icon="📊" title="Izveštaji">
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon="🖨️" label="Štampaj" onClick={printChosen} />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>
      <PreviewNotice />

      <main className="screen__main reports__main">
        <ReportMenu
          chosen={chosen}
          onChoose={choose}
          onSummary={openSummary}
          params={params}
          onParamsChange={setParams}
          onLookup={() => setLookupOpen(true)}
          status={<StatusLine status={status} />}
        />
      </main>

      <ScreenFooter />
      <section className="screen__print">{printJob}</section>

      {lookupOpen && (
        <LookupDialog
          title="Dobavljači"
          icon="🧑‍💼"
          columns={SUPPLIER_COLUMNS}
          rows={SUPPLIERS}
          getRowKey={(s) => s.code}
          initialKey={SUPPLIERS.some((s) => s.code === params.supplierCode.trim()) ? params.supplierCode.trim() : null}
          onPick={(s) => {
            setParams((p) => ({ ...p, supplierCode: s.code }))
            setLookupOpen(false)
          }}
          onClose={closeLookup}
          exportName="dobavljaci"
          xmlNames={{ root: 'suppliers', row: 'supplier' }}
          onPrint={() => setStatus(PREVIEW_STATUS)}
        />
      )}
    </div>
  )
}
