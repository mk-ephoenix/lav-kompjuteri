import type { Page } from '../types/navigation'

const items: { page: Page; label: string }[] = [
  { page: 'home', label: 'Home' },
  { page: 'settings', label: 'Settings' },
]

type Props = {
  current: Page
  onNavigate: (page: Page) => void
}

export function NavBar({ current, onNavigate }: Props) {
  return (
    <nav className="navbar">
      <span className="brand">Lav Kompjuteri</span>
      {items.map((item) => (
        <button
          key={item.page}
          type="button"
          className={item.page === current ? 'nav-item active' : 'nav-item'}
          aria-current={item.page === current ? 'page' : undefined}
          onClick={() => onNavigate(item.page)}
        >
          {item.label}
        </button>
      ))}
    </nav>
  )
}
