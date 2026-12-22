import { useState } from 'react'
import { BannerDateTime } from '../components/BannerDateTime'
import { MenuBar } from '../components/MenuBar'
import { Showcase } from '../components/Showcase'
import {
  ArrowBallIcon,
  BarcodeIcon,
  CrateIcon,
  ForkliftIcon,
  PalletIcon,
  SafeIcon,
} from '../components/TileIcons'
import { TileButton } from '../components/TileButton'
import type { HomeAction, Menu } from '../types/menu'
import { useAppVersion } from '../hooks/useAppVersion'
import { useCompanyState } from '../hooks/useCompany'
import './HomeScreen.css'

// Spec: docs/screens/home/DESCRIPTION.md and the screenshots next to it.
// Tiles and menu items call onOpen with their id; App opens the screens that exist.
// "KRAJ" (tile and Ostalo menu) sends id 'exit'; App quits the desktop app.

const MENUS: Menu[] = [
  {
    id: 'master-data',
    label: 'Šifarnik',
    items: [
      // Spelled as in the spec (the tile below says "Ambalaža").
      { id: 'packaging', label: 'Ambalaza' },
      { id: 'fruit', label: 'Voće' },
      { id: 'suppliers', label: 'Dobavljači' },
      { id: 'taxes', label: 'Porezi' },
    ],
  },
  {
    id: 'processing',
    label: 'Obrada',
    items: [
      { id: 'receipt-note', label: 'Prijemni list' },
      { id: 'payouts', label: 'Isplate' },
      { id: 'invoice-delivery-note', label: 'Račun - otpremnica' },
    ],
  },
  {
    id: 'reports',
    label: 'Izveštaji',
    items: [
      { id: 'goods-report', label: 'Robni izveštaj' },
      { id: 'financial-report', label: 'Finansijski izveštaj' },
      { id: 'supplier-ledger', label: 'Kartica dobavljača' },
      { id: 'supplier-balance', label: 'Stanje dobavljača' },
      { id: 'packaging-balance', label: 'Pregled zaduženja ambalaže' },
      {
        id: 'summary-report',
        label: 'Sumarni izveštaj',
        items: [
          { id: 'purchased-quantity', label: 'Količina otkupljenog voća' },
          { id: 'purchased-value', label: 'Vrednost otkupljenog voća' },
          { id: 'paid-to-date', label: 'Isplaćeno do sada' },
        ],
      },
      { id: 'quantities-by-price', label: 'Količine po cenama' },
    ],
  },
  {
    id: 'contracts',
    label: 'Ugovori',
    items: [
      { id: 'service-contract', label: 'Ugovor o pružanju usluga' },
      { id: 'vehicle-lease-contract', label: 'Ugovor o zakupu vozila' },
      { id: 'purchase-contract', label: 'Ugovor o otkupu' },
    ],
  },
  {
    id: 'other',
    label: 'Ostalo',
    items: [
      { id: 'company', label: 'Podaci o firmi' },
      { id: 'backup', label: 'Rezervna kopija' },
      { id: 'about', label: 'O programu' },
      { id: 'audit', label: 'Revizija' },
      { id: 'reindex-database', label: 'Reindeks baza' },
      { id: 'exit', label: 'KRAJ' },
    ],
  },
]

const LEFT_ACTIONS: HomeAction[] = [
  { id: 'receipt-note', label: 'Prijemni list', icon: '⚙️' },
  { id: 'reports', label: 'Izveštaji', icon: '📊' },
  { id: 'payouts', label: 'Isplate', icon: <SafeIcon /> },
  { id: 'suppliers', label: 'Dobavljači', icon: '👥' },
  { id: 'fruit', label: 'Voće', icon: '🍎' },
  { id: 'packaging', label: 'Ambalaža', icon: <CrateIcon /> },
  { id: 'purchase-point', label: 'Otkupno mesto', icon: '🗺️' },
  // KEP = "Knjiga evidencije prometa" (turnover ledger); the acronym is its usual name.
  { id: 'turnover-ledger', label: 'KEP', icon: '📕' },
]

const RIGHT_ACTIONS: HomeAction[] = [
  { id: 'pallet-forming', label: 'Formiranje paleta', icon: <PalletIcon /> },
  { id: 'freezing', label: 'Zamrzavanje', icon: '❄️' },
  { id: 'work-order', label: 'Radni nalog', icon: '📋' },
  { id: 'pallet-sheet', label: 'Paletni list (Presipanje)', icon: <BarcodeIcon /> },
  { id: 'dispatch-note', label: 'Otpremnica (Lista utovara)', icon: <ForkliftIcon /> },
  { id: 'cold-storage-log', label: 'Dnevna evidencija rada hladnjače', icon: '📄' },
  { id: 'traceability', label: 'Sledljivost', icon: <ArrowBallIcon /> },
  { id: 'accounting-export', label: 'Prenos u knjigovodstvo', icon: '📚' },
]

const SHOWCASE_PICTURES = ['📋', '🍓', '🍎', '🍒', '🫐']

interface HomeScreenProps {
  /** Called with the id of the clicked tile or menu item, e.g. "suppliers". */
  onOpen?: (id: string) => void
}

export function HomeScreen({ onOpen }: HomeScreenProps) {
  const { company, loaded } = useCompanyState()
  // The tile under the mouse (or keyboard focus); its icon is shown large in the center.
  const [hovered, setHovered] = useState<HomeAction | null>(null)
  const version = useAppVersion()

  const renderTile = (action: HomeAction) => (
    <TileButton
      key={action.id}
      label={action.label}
      icon={action.icon}
      onClick={() => onOpen?.(action.id)}
      onHoverChange={(isHovered) =>
        setHovered((current) => {
          if (isHovered) return action
          // Only clear if this tile is still the highlighted one.
          return current?.id === action.id ? null : current
        })
      }
    />
  )

  return (
    <div className="home">
      <MenuBar menus={MENUS} onSelect={(_menu, item) => onOpen?.(item.id)} />

      <header className="home__banner">
        <h1 className="home__title">Otkup voća i povrća</h1>
        <BannerDateTime className="home__datetime" />
      </header>

      <main className="home__main">
        <nav className="home__actions home__actions--left" aria-label="Glavne akcije">
          {LEFT_ACTIONS.map(renderTile)}
        </nav>

        <div className="home__center">
          <Showcase
            pictures={SHOWCASE_PICTURES}
            highlight={hovered && { key: hovered.id, picture: hovered.icon }}
          />
          <div className="home__exit">
            <TileButton label="KRAJ" onClick={() => onOpen?.('exit')} />
          </div>
        </div>

        <nav className="home__actions home__actions--right" aria-label="Paletizacija i otprema">
          {RIGHT_ACTIONS.map(renderTile)}
        </nav>
      </main>

      <section className="home__company" aria-label="Firma">
        {loaded && company.name === '' ? (
          <p className="home__company-missing">
            Unesite podatke o firmi: <button type="button" onClick={() => onOpen?.('company')}>Ostalo → Podaci o firmi</button>
          </p>
        ) : (
          <>
            <p className="home__company-name">{company.name}</p>
            <p className="home__company-address">{company.address}</p>
          </>
        )}
      </section>

      <footer className="home__footer">
        <span>Copyright Lav Kompjuteri</span>
        <span>Verzija:{version}</span>
      </footer>
    </div>
  )
}
