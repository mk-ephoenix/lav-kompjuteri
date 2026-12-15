import { useNow } from '../hooks/useNow'
import { formatLongDate, toIsoDate } from '../utils/formatDate'
import { AnalogClock } from './AnalogClock'

/**
 * Today's date and a live analog clock. Kept in its own component so the
 * per-second tick re-renders only this, not the whole page.
 */
export function BannerDateTime({ className }: { className?: string }) {
  const now = useNow()

  return (
    <div className={className}>
      <time dateTime={toIsoDate(now)}>{formatLongDate(now)}</time>
      <AnalogClock time={now} size={44} />
    </div>
  )
}
