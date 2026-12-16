import { useState } from 'react'
import { NavBar } from './components/NavBar'
import { HomePage } from './pages/HomePage'
import { SettingsPage } from './pages/SettingsPage'
import type { Page } from './types/navigation'

// Simple state-based navigation: a desktop window has no address bar, so a
// router library isn't needed. The app always starts on the home page.
function App() {
  const [page, setPage] = useState<Page>('home')

  return (
    <>
      <NavBar current={page} onNavigate={setPage} />
      {page === 'home' && <HomePage onNavigate={setPage} />}
      {page === 'settings' && <SettingsPage />}
    </>
  )
}

export default App
