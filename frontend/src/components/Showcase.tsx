import { useEffect, useState, type ReactNode } from 'react'
import './Showcase.css'

interface ShowcaseHighlight {
  /** Changes whenever a different picture is highlighted, to replay the entry animation. */
  key: string
  picture: ReactNode
}

interface ShowcaseProps {
  /** Pictures (emoji for now) shown one after another. */
  pictures: string[]
  /** Shown instead of the rotating pictures while set (e.g. the icon of the hovered tile). */
  highlight?: ShowcaseHighlight | null
  intervalMs?: number
}

/**
 * Large centerpiece picture that cross-fades to the next one every few seconds.
 * While `highlight` is set it shows that picture instead and pauses the rotation.
 */
export function Showcase({ pictures, highlight = null, intervalMs = 5000 }: ShowcaseProps) {
  const [tick, setTick] = useState(0)
  const active = pictures.length > 0 && !highlight ? tick % pictures.length : -1
  const paused = highlight !== null

  useEffect(() => {
    if (pictures.length < 2 || paused) return
    const id = window.setInterval(() => setTick((t) => t + 1), intervalMs)
    return () => window.clearInterval(id)
  }, [pictures.length, intervalMs, paused])

  return (
    <div className="showcase" aria-hidden="true">
      {pictures.map((picture, i) => (
        // Pictures may repeat, so the position is the stable key.
        // oxlint-disable-next-line react/no-array-index-key
        <span key={i} className={`showcase__picture${i === active ? ' is-active' : ''}`}>
          {picture}
        </span>
      ))}
      {highlight && (
        <span key={highlight.key} className="showcase__picture showcase__picture--highlight is-active">
          {highlight.picture}
        </span>
      )}
    </div>
  )
}
