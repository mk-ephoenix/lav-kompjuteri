import { Quit } from '../wailsjs/runtime/runtime'
import { navigate, useHashRoute } from './hooks/useHashRoute'
import { useReportPrintPreview } from './hooks/useReportPrintPreview'
import { AboutScreen } from './screens/AboutScreen'
import { AccountingExportScreen } from './screens/AccountingExportScreen'
import { AuditScreen } from './screens/AuditScreen'
import { BackupScreen } from './screens/BackupScreen'
import { ColdStorageLogScreen } from './screens/ColdStorageLogScreen'
import { CompanyScreen } from './screens/CompanyScreen'
import { DispatchNoteScreen } from './screens/DispatchNoteScreen'
import { FreezingScreen } from './screens/FreezingScreen'
import { FruitScreen } from './screens/FruitScreen'
import { HomeScreen } from './screens/HomeScreen'
import { InvoiceDeliveryNoteScreen } from './screens/InvoiceDeliveryNoteScreen'
import { PackagingBalanceScreen } from './screens/PackagingBalanceScreen'
import { PackagingScreen } from './screens/PackagingScreen'
import { PalletFormingScreen } from './screens/PalletFormingScreen'
import { PalletSheetScreen } from './screens/PalletSheetScreen'
import { PayoutsScreen } from './screens/PayoutsScreen'
import { PurchaseContractScreen } from './screens/PurchaseContractScreen'
import { PurchasePointScreen } from './screens/PurchasePointScreen'
import { ReceiptNoteScreen } from './screens/ReceiptNoteScreen'
import { ReindexDatabaseScreen } from './screens/ReindexDatabaseScreen'
import { ReportsScreen } from './screens/ReportsScreen'
import { ServiceContractScreen } from './screens/ServiceContractScreen'
import { SuppliersScreen } from './screens/SuppliersScreen'
import { TaxesScreen } from './screens/TaxesScreen'
import { TraceabilityScreen } from './screens/TraceabilityScreen'
import { TurnoverLedgerScreen } from './screens/TurnoverLedgerScreen'
import { VehicleLeaseContractScreen } from './screens/VehicleLeaseContractScreen'
import { WorkOrderScreen } from './screens/WorkOrderScreen'

/** Ids of home-screen tiles and menu items that open a screen with that route. */
const SCREEN_ROUTES = new Set(['suppliers', 'packaging', 'fruit', 'purchase-point', 'receipt-note', 'payouts', 'turnover-ledger', 'freezing', 'pallet-forming', 'reports', 'cold-storage-log', 'accounting-export', 'about', 'audit', 'reindex-database', 'service-contract', 'vehicle-lease-contract', 'purchase-contract', 'taxes', 'packaging-balance', 'invoice-delivery-note', 'dispatch-note', 'work-order', 'pallet-sheet', 'traceability', 'company', 'backup'])

/**
 * Home menu entries of the Izveštaji menu: they open the Izveštaji screen with that
 * report already chosen (route `reports/<id>`, docs/screens/reports).
 */
const REPORT_MENU_IDS = new Set([
  'goods-report',
  'financial-report',
  'supplier-ledger',
  'supplier-balance',
  'purchased-quantity',
  'purchased-value',
  'paid-to-date',
  'quantities-by-price',
])

function App() {
  const route = useHashRoute()
  useReportPrintPreview()

  if (route === 'suppliers') return <SuppliersScreen onBack={() => navigate('')} />
  if (route === 'packaging') return <PackagingScreen onBack={() => navigate('')} />
  if (route === 'fruit') return <FruitScreen onBack={() => navigate('')} />
  if (route === 'purchase-point') return <PurchasePointScreen onBack={() => navigate('')} />
  if (route === 'receipt-note') return <ReceiptNoteScreen onBack={() => navigate('')} />
  if (route === 'payouts') return <PayoutsScreen onBack={() => navigate('')} />
  if (route === 'turnover-ledger') return <TurnoverLedgerScreen onBack={() => navigate('')} />
  if (route === 'freezing') return <FreezingScreen onBack={() => navigate('')} />
  if (route === 'pallet-forming') return <PalletFormingScreen onBack={() => navigate('')} />
  if (route === 'cold-storage-log') return <ColdStorageLogScreen onBack={() => navigate('')} />
  if (route === 'accounting-export') return <AccountingExportScreen onBack={() => navigate('')} />
  if (route === 'backup') return <BackupScreen onBack={() => navigate('')} />
  if (route === 'company') return <CompanyScreen onBack={() => navigate('')} />
  if (route === 'about') return <AboutScreen onBack={() => navigate('')} />
  if (route === 'audit') return <AuditScreen onBack={() => navigate('')} />
  if (route === 'reindex-database') return <ReindexDatabaseScreen onBack={() => navigate('')} />
  if (route === 'service-contract') return <ServiceContractScreen onBack={() => navigate('')} />
  if (route === 'vehicle-lease-contract') return <VehicleLeaseContractScreen onBack={() => navigate('')} />
  if (route === 'purchase-contract') return <PurchaseContractScreen onBack={() => navigate('')} />
  if (route === 'taxes') return <TaxesScreen onBack={() => navigate('')} />
  if (route === 'packaging-balance') return <PackagingBalanceScreen onBack={() => navigate('')} />
  if (route === 'invoice-delivery-note') return <InvoiceDeliveryNoteScreen onBack={() => navigate('')} />
  if (route === 'dispatch-note') return <DispatchNoteScreen onBack={() => navigate('')} />
  if (route === 'work-order') return <WorkOrderScreen onBack={() => navigate('')} />
  if (route === 'pallet-sheet') return <PalletSheetScreen onBack={() => navigate('')} />
  if (route === 'traceability') return <TraceabilityScreen onBack={() => navigate('')} />
  if (route === 'reports' || route.startsWith('reports/')) {
    // key: a different menu entry while the screen is open starts it again with that report.
    return <ReportsScreen key={route} initialReport={route.split('/')[1]} onBack={() => navigate('')} />
  }

  return (
    <HomeScreen
      onOpen={(id) => {
        // "KRAJ" closes the desktop app (after "Zatvoriti program?", backend/close.go).
        if (id === 'exit') Quit()
        else if (SCREEN_ROUTES.has(id)) navigate(id)
        else if (REPORT_MENU_IDS.has(id)) navigate(`reports/${id}`)
      }}
    />
  )
}

export default App
