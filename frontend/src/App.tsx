import { Quit } from '../wailsjs/runtime/runtime'
import { navigate, useHashRoute } from './hooks/useHashRoute'
import { useReportPrintPreview } from './hooks/useReportPrintPreview'
import { FruitScreen } from './pages/FruitScreen'
import { HomeScreen } from './pages/HomeScreen'
import { PackagingScreen } from './pages/PackagingScreen'
import { PurchasePointScreen } from './pages/PurchasePointScreen'
import { ReceiptNoteScreen } from './pages/ReceiptNoteScreen'
import { SuppliersScreen } from './pages/SuppliersScreen'

/** Ids of home-screen tiles and menu items that open a screen with that route. */
const SCREEN_ROUTES = new Set(['suppliers', 'packaging', 'fruit', 'purchase-point', 'receipt-note'])

function App() {
  const route = useHashRoute()
  useReportPrintPreview()

  if (route === 'suppliers') return <SuppliersScreen onBack={() => navigate('')} />
  if (route === 'packaging') return <PackagingScreen onBack={() => navigate('')} />
  if (route === 'fruit') return <FruitScreen onBack={() => navigate('')} />
  if (route === 'purchase-point') return <PurchasePointScreen onBack={() => navigate('')} />
  if (route === 'receipt-note') return <ReceiptNoteScreen onBack={() => navigate('')} />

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
