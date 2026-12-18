import './ScreenTabs.css'

// Tabs under a module screen's header (docs/screens/COMMON.md, "Tabs"):
// grey tabs, the active one green, as in the old app. The screen renders the
// active tab's content itself.

export interface ScreenTab<T extends string> {
  id: T
  label: string
}

interface ScreenTabsProps<T extends string> {
  /** Accessible name of the tab list, usually the screen title. */
  label: string
  tabs: readonly ScreenTab<T>[]
  value: T
  onChange: (id: T) => void
}

export function ScreenTabs<T extends string>({ label, tabs, value, onChange }: ScreenTabsProps<T>) {
  return (
    <div className="screen-tabs" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}>
          {t.label}
        </button>
      ))}
    </div>
  )
}
