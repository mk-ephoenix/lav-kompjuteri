import './Gauge.css'

// The round progress gauge of the old Revizija and Reindeksiranje baze
// windows: a blue dial 0–100 with a red needle. Also used by
// ReindexDatabaseScreen. TODO: move to components/ if a third screen needs it.

interface GaugeProps {
  /** 0–100 */
  value: number
  size?: number
  label: string
}

// The scale runs over 270°, from bottom left (0) to bottom right (100).
const START = 225
const SWEEP = 270
const angleOf = (value: number) => START - (Math.min(100, Math.max(0, value)) / 100) * SWEEP

const point = (deg: number, r: number) => {
  const rad = (deg * Math.PI) / 180
  return { x: Math.cos(rad) * r, y: -Math.sin(rad) * r }
}

const MINOR = Array.from({ length: 51 }, (_, i) => i * 2)
const MAJOR = Array.from({ length: 11 }, (_, i) => i * 10)

export function Gauge({ value, size = 240, label }: GaugeProps) {
  const tip = point(angleOf(value), 62)
  const tail = point(angleOf(value) + 180, 12)
  return (
    <svg className="gauge" width={size} height={size} viewBox="-100 -100 200 200" role="img" aria-label={label}>
      <defs>
        <radialGradient id="gauge-rim" cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#f4f4f4" />
          <stop offset="1" stopColor="#9a9a9a" />
        </radialGradient>
        <linearGradient id="gauge-face" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4e6f98" />
          <stop offset="0.55" stopColor="#6f9cc0" />
          <stop offset="1" stopColor="#9ff6ff" />
        </linearGradient>
      </defs>
      <circle r="98" fill="url(#gauge-rim)" />
      <circle r="86" fill="#123a6e" />
      <circle r="82" fill="url(#gauge-face)" />
      {MINOR.map((v) => {
        const major = v % 10 === 0
        const a = point(angleOf(v), 80)
        const b = point(angleOf(v), major ? 70 : 75)
        return (
          <line key={v} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={major ? 'gauge__tick gauge__tick--major' : 'gauge__tick'} />
        )
      })}
      {MAJOR.map((v) => {
        const p = point(angleOf(v), 60)
        return (
          <text key={v} x={p.x} y={p.y} className="gauge__number">
            {v}
          </text>
        )
      })}
      <line x1={tail.x} y1={tail.y} x2={tip.x} y2={tip.y} className="gauge__needle" />
      <circle r="9" className="gauge__hub" />
    </svg>
  )
}
