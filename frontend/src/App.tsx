import { Quit } from '../wailsjs/runtime/runtime'
import { navigate, useHashRoute } from './hooks/useHashRoute'
import { useReportPrintPreview } from './hooks/useReportPrintPreview'
import { FreezingScreen } from './screens/FreezingScreen'
import { FruitScreen } from './screens/FruitScreen'
import { HomeScreen } from './screens/HomeScreen'
import { PackagingScreen } from './screens/PackagingScreen'
import { PalletFormingScreen } from './screens/PalletFormingScreen'
import { PayoutsScreen } from './screens/PayoutsScreen'
import { PurchasePointScreen } from './screens/PurchasePointScreen'
import { ReceiptNoteScreen } from './screens/ReceiptNoteScreen'
import { SuppliersScreen } from './screens/SuppliersScreen'
import { TurnoverLedgerScreen } from './screens/TurnoverLedgerScreen'

/** Ids of home-screen tiles and menu items that open a screen with that route. */
const SCREEN_ROUTES = new Set(['suppliers', 'packaging', 'fruit', 'purchase-point', 'receipt-note', 'payouts', 'turnover-ledger', 'freezing', 'pallet-forming'])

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

  return (
    <HomeScreen
      onOpen={(id) => {
        // "KRAJ" closes the desktop app (after "Zatvoriti program?", backend/close.go).
        if (id === 'exit') Quit()
        else if (SCREEN_ROUTES.has(id)) navigate(id)
      }}
    />
  )
}

export default App
