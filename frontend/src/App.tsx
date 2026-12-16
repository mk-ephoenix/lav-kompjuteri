import { navigate, useHashRoute } from './hooks/useHashRoute'
import { HomeScreen } from './pages/HomeScreen'
import { SuppliersScreen } from './pages/SuppliersScreen'

/** Ids of home-screen tiles and menu items that open a screen with that route. */
const SCREEN_ROUTES = new Set(['suppliers'])

function App() {
  const route = useHashRoute()

  if (route === 'suppliers') return <SuppliersScreen onBack={() => navigate('')} />

  return <HomeScreen onOpen={(id) => SCREEN_ROUTES.has(id) && navigate(id)} />
}

export default App
