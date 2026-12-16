import { code128Widths } from '../utils/code128'

interface BarcodeProps {
  value: string
  /** Width of the narrowest bar in mm; the barcode is as wide as its content needs. */
  moduleMm?: number
  className?: string
}

/** Code 128 barcode as SVG. Its height comes from CSS; its width from the content. */
export function Barcode({ value, moduleMm = 0.22, className }: BarcodeProps) {
  const widths = code128Widths(value)
  const quiet = 10 // blank modules on each side (Code 128 minimum), needed by scanners
  const bars: { x: number; w: number }[] = []
  let x = quiet
  widths.forEach((w, i) => {
    if (i % 2 === 0) bars.push({ x, w })
    x += w
  })
  return (
    <svg
      className={className}
      viewBox={`0 0 ${x + quiet} 40`}
      preserveAspectRatio="none"
      style={{ width: `${(x + quiet) * moduleMm}mm` }}
      role="img"
      aria-label={`Bar kod ${value}`}
      shapeRendering="crispEdges"
    >
      {bars.map((b) => (
        <rect key={b.x} x={b.x} y="0" width={b.w} height="40" fill="#000" />
      ))}
    </svg>
  )
}
