import './AnalogClock.css'

interface AnalogClockProps {
  time: Date
  size?: number
}

const TICKS = Array.from({ length: 12 }, (_, i) => i * 30)

/** Minimal white analog clock: 12 tick marks and hour/minute/second hands. */
export function AnalogClock({ time, size = 64 }: AnalogClockProps) {
  const seconds = time.getSeconds()
  const minutes = time.getMinutes() + seconds / 60
  const hours = (time.getHours() % 12) + minutes / 60

  return (
    <svg
      className="analog-clock"
      width={size}
      height={size}
      viewBox="-50 -50 100 100"
      role="img"
      aria-label={time.toLocaleTimeString('sr-Latn')}
    >
      {TICKS.map((deg) => (
        <line
          key={deg}
          className="analog-clock__tick"
          x1="0"
          y1={deg % 90 === 0 ? -48 : -46}
          x2="0"
          y2="-40"
          transform={`rotate(${deg})`}
        />
      ))}
      <line
        className="analog-clock__hand analog-clock__hand--hour"
        x1="0"
        y1="4"
        x2="0"
        y2="-22"
        transform={`rotate(${hours * 30})`}
      />
      <line
        className="analog-clock__hand analog-clock__hand--minute"
        x1="0"
        y1="5"
        x2="0"
        y2="-34"
        transform={`rotate(${minutes * 6})`}
      />
      <line
        className="analog-clock__hand analog-clock__hand--second"
        x1="0"
        y1="6"
        x2="0"
        y2="-38"
        transform={`rotate(${seconds * 6})`}
      />
    </svg>
  )
}
