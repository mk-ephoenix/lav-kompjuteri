import { SettingsPanel } from '../components/SettingsPanel'
import { StatusPanel } from '../components/StatusPanel'

export function SettingsPage() {
  return (
    <main>
      <h1>Settings</h1>
      <StatusPanel />
      <SettingsPanel />
    </main>
  )
}
