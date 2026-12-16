import type { Page } from '../types/navigation'

type Props = {
  onNavigate: (page: Page) => void
}

export function HomePage({ onNavigate }: Props) {
  return (
    <main>
      <section className="hero-card">
        <h1>Welcome to Lav Kompjuteri</h1>
        <p className="muted">Everything runs on this computer. No internet connection needed.</p>
      </section>

      <div className="tiles">
        <button type="button" className="tile" onClick={() => onNavigate('settings')}>
          <strong>Settings</strong>
          <span className="muted">App settings and database status</span>
        </button>
      </div>
    </main>
  )
}
