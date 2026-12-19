import { useState, type ReactNode } from 'react'
import { PREVIEW_MESSAGE, PreviewNotice } from '../components/PreviewNotice'
import { ScreenFooter, ScreenHeader, ToolbarButton, type Status } from '../components/ScreenChrome'
import { ScreenTabs, type ScreenTab } from '../components/ScreenTabs'
import { BackArrowIcon, ForkliftIcon } from '../components/TileIcons'
import { usePrintJob } from '../hooks/usePrintJob'
import { toIsoDate } from '../utils/formatDate'
import { DispatchNotePrintout } from './dispatch-note/DispatchNotePrintout'
import { newNoteDraft, toNoteDraft } from './dispatch-note/draft'
import { ItemsPanel } from './dispatch-note/ItemsPanel'
import { NoteFormPanel } from './dispatch-note/NoteFormPanel'
import { ReviewTab } from './dispatch-note/ReviewTab'
import { SAMPLE_NOTES, type DispatchNote } from './dispatch-note/sampleData'
import './DispatchNoteScreen.css'

// Spec: docs/screens/dispatch-note/DESCRIPTION.md and the screenshots next to it.
// UI PREVIEW (COMMON.md, "UI Previews"): sample rows, no bindings. SNIMI,
// Snimi and Brisanje show PREVIEW_MESSAGE; Štampa prints the sample note (the
// open one on Unos, the selected one on Pregled); tabs, selecting rows, the
// article lookup, Novi dok. and typing work. Unos starts with the newest
// sample note open, so its items grid shows rows.

type Tab = 'entry' | 'review'

const TABS: readonly ScreenTab<Tab>[] = [
  { id: 'entry', label: 'Unos otpremnice' },
  { id: 'review', label: 'Pregled otpremnice' },
]

/** The number a new note gets: highest + 1. */
const nextNumber = () => SAMPLE_NOTES.reduce((max, n) => Math.max(max, n.number), 0) + 1

interface DispatchNoteScreenProps {
  onBack: () => void
}

export function DispatchNoteScreen({ onBack }: DispatchNoteScreenProps) {
  const [tab, setTab] = useState<Tab>('entry')
  const [open, setOpen] = useState<DispatchNote | null>(SAMPLE_NOTES[0] ?? null)
  const [draft, setDraft] = useState(() => toNoteDraft(SAMPLE_NOTES[0]))
  const [generation, setGeneration] = useState(0)
  const [selected, setSelected] = useState<DispatchNote | null>(SAMPLE_NOTES[0] ?? null)
  const [entryStatus, setEntryStatus] = useState<Status | null>(null)
  const [reviewStatus, setReviewStatus] = useState<Status | null>(null)
  const notYet = () => (tab === 'entry' ? setEntryStatus : setReviewStatus)({ kind: 'info', text: PREVIEW_MESSAGE })
  const [printJob, print] = usePrintJob<ReactNode>()

  const printNote = () => {
    if (tab === 'entry') {
      setEntryStatus(null)
      print(<DispatchNotePrintout note={draft} items={open?.items ?? []} printedAt={new Date()} />)
    } else if (!selected) {
      setReviewStatus({ kind: 'error', text: 'Izaberite otpremnicu u tabeli.' })
    } else {
      setReviewStatus(null)
      print(<DispatchNotePrintout note={toNoteDraft(selected)} items={selected.items} printedAt={new Date()} />)
    }
  }

  const load = (n: DispatchNote | null) => {
    setOpen(n)
    setDraft(n ? toNoteDraft(n) : newNoteDraft(nextNumber(), toIsoDate(new Date())))
    setGeneration((g) => g + 1)
    setEntryStatus(null)
  }

  return (
    <div className="screen dispatch-note">
      <ScreenHeader icon={<ForkliftIcon />} title="Otpremnice">
        <nav className="screen__toolbar" aria-label="Akcije">
          {tab === 'review' && (
            <ToolbarButton icon={<span className="dispatch-note__delete-icon">✖</span>} label="Brisanje" onClick={notYet} />
          )}
          <ToolbarButton icon="🖨️" label="Štampa" onClick={printNote} />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>
      <PreviewNotice />

      <ScreenTabs label="Otpremnice" tabs={TABS} value={tab} onChange={setTab} />

      <main
        className="screen__main dispatch-note__main"
        role="tabpanel"
        aria-label={TABS.find((t) => t.id === tab)?.label}
      >
        {tab === 'entry' && (
          <div className="dispatch-note__entry">
            <NoteFormPanel
              draft={draft}
              onChange={setDraft}
              generation={generation}
              onSave={notYet}
              status={entryStatus}
            />
            <ItemsPanel key={generation} items={open?.items ?? []} onNewNote={() => load(null)} />
          </div>
        )}
        {tab === 'review' && (
          <ReviewTab
            selected={selected}
            onSelect={setSelected}
            onOpen={(n) => {
              load(n)
              setTab('entry')
            }}
            status={reviewStatus}
            setStatus={setReviewStatus}
          />
        )}
      </main>

      <ScreenFooter />
      <section className="screen__print">{printJob}</section>
    </div>
  )
}
