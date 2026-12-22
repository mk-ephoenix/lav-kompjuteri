import { PreviewNotice } from '../components/PreviewNotice'
import { ScreenFooter, ScreenHeader, ToolbarButton } from '../components/ScreenChrome'
import { BackArrowIcon } from '../components/TileIcons'
import { useAppVersion } from '../hooks/useAppVersion'
import { ABOUT } from './about/sampleData'
import './AboutScreen.css'

// Spec: docs/screens/about/DESCRIPTION.md and the screenshot next to it.
// UI preview: fixed texts; OK goes back like Nazad. E-mail and web address
// are plain text (the app is offline; opening them is a TODO).

export function AboutScreen({ onBack }: { onBack: () => void }) {
  const version = useAppVersion()
  return (
    <div className="screen about">
      <ScreenHeader icon="ℹ️" title="O programu">
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>
      <PreviewNotice />

      <main className="screen__main about__main">
        <section className="about__panel" aria-label="O programu">
          <div className="about__info">
            <p>Ime programa: {ABOUT.programName}</p>
            <p>Verzija:{version}</p>
            <p>{ABOUT.copyright}</p>
            <p>Opis: {ABOUT.description}</p>
            <p className="about__contact">{ABOUT.email}</p>
            <p className="about__contact">{ABOUT.website}</p>
          </div>
          <div className="about__notes">
            {ABOUT.notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </div>
          <button type="button" className="about__ok" onClick={onBack}>
            OK
          </button>
        </section>
      </main>

      <ScreenFooter />
    </div>
  )
}
