import { useId } from 'react'

// Hand-drawn SVG icons for buttons that have no matching emoji.
// Each one depicts the same object as the icon in the original desktop app.

const svgProps = {
  width: 30,
  height: 30,
  viewBox: '0 0 32 32',
  'aria-hidden': true,
  focusable: false,
} as const

/** Barcode label (Paletni list). */
export function BarcodeIcon() {
  // [x, width] of each bar.
  const bars: [number, number][] = [
    [4, 1.5], [6.5, 1], [8.5, 2], [11.5, 1], [13.5, 1.5], [16, 1],
    [18, 2.5], [21.5, 1], [23.5, 1.5], [26, 1], [27.5, 0.8],
  ]
  return (
    <svg {...svgProps}>
      <rect x="2" y="5" width="28" height="22" rx="1.5" fill="#fff" stroke="#8a8a8a" />
      {bars.map(([x, w]) => (
        <rect key={x} x={x} y="7.5" width={w} height="13" fill="#111" />
      ))}
      <text x="16" y="25.6" fontSize="4.6" fontFamily="monospace" textAnchor="middle" textLength="24" lengthAdjust="spacingAndGlyphs" fill="#111">
        1 234567 89
      </text>
    </svg>
  )
}

/** Forklift carrying boxes (Otpremnica). */
export function ForkliftIcon() {
  return (
    <svg {...svgProps}>
      {/* load */}
      <rect x="22.5" y="12" width="9" height="11" fill="#c8894a" stroke="#7a4d22" strokeWidth="0.8" />
      <line x1="22.5" y1="17.5" x2="31.5" y2="17.5" stroke="#7a4d22" strokeWidth="0.8" />
      <rect x="25.5" y="12" width="3" height="11" fill="#e2b27a" opacity="0.7" />
      {/* mast and forks */}
      <rect x="20" y="3" width="2" height="24" fill="#555" />
      <rect x="21" y="23" width="11" height="1.8" fill="#444" />
      {/* cab frame */}
      <path d="M7 14 L9 5 H18 V14" fill="none" stroke="#333" strokeWidth="1.6" strokeLinejoin="round" />
      {/* body */}
      <path d="M2 16 Q2 13 5 13 H20 V25 H2 Z" fill="#f4b400" stroke="#9a6b00" strokeWidth="0.8" />
      <rect x="2" y="16" width="5" height="9" fill="#c98f00" />
      {/* wheels */}
      <circle cx="7" cy="26" r="4" fill="#2b2b2b" />
      <circle cx="7" cy="26" r="1.5" fill="#bbb" />
      <circle cx="17" cy="27" r="3" fill="#2b2b2b" />
      <circle cx="17" cy="27" r="1.1" fill="#bbb" />
    </svg>
  )
}

/** Glossy blue ball with a white right arrow (Sledljivost). */
export function ArrowBallIcon() {
  const id = useId()
  return (
    <svg {...svgProps}>
      <defs>
        <radialGradient id={`${id}-ball`} cx="0.38" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#9fd3ff" />
          <stop offset="0.55" stopColor="#2f86e0" />
          <stop offset="1" stopColor="#0d4a9c" />
        </radialGradient>
      </defs>
      <circle cx="16" cy="16" r="14" fill={`url(#${id}-ball)`} stroke="#0b3d80" strokeWidth="0.8" />
      <path
        d="M7 13 H16 V8 L25 16 L16 24 V19 H7 Z"
        fill="#fff"
        stroke="#d8ecff"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      <ellipse cx="12" cy="8.5" rx="6" ry="2.6" fill="#fff" opacity="0.35" />
    </svg>
  )
}

/** Red plastic crate (Ambalaža). */
export function CrateIcon() {
  const holes = [7, 11.5, 16, 20.5]
  return (
    <svg {...svgProps}>
      {/* back rim */}
      <path d="M6 6 H29 L26 9 H3 Z" fill="#8f1414" />
      {/* front */}
      <path d="M3 9 H26 L24 29 H5 Z" fill="#d42a2a" stroke="#7d0f0f" strokeWidth="0.8" />
      {/* side */}
      <path d="M26 9 L29 6 L27.5 25 L24 29 Z" fill="#a51c1c" stroke="#7d0f0f" strokeWidth="0.8" />
      {/* vent slots */}
      {holes.map((x) =>
        [13, 18, 23].map((y) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="3" height="3.2" rx="0.6" fill="#6e0b0b" />
        )),
      )}
      {/* handle */}
      <rect x="11" y="10.5" width="7" height="1.8" rx="0.9" fill="#6e0b0b" />
    </svg>
  )
}

/** Open steel safe with stacks of gold coins (Isplate). */
export function SafeIcon() {
  const id = useId()
  const coinStack = (x: number, y: number, n: number) =>
    Array.from({ length: n }, (_, i) => (
      <ellipse
        key={`${x}-${y}-${i}`}
        cx={x}
        cy={y - i * 1.6}
        rx="3.2"
        ry="1.3"
        fill="#f2c94c"
        stroke="#a87b12"
        strokeWidth="0.5"
      />
    ))
  return (
    <svg {...svgProps}>
      <defs>
        <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d9dee5" />
          <stop offset="1" stopColor="#7d8794" />
        </linearGradient>
      </defs>
      {/* body */}
      <rect x="3" y="3" width="21" height="24" rx="1.5" fill={`url(#${id}-steel)`} stroke="#4a525c" strokeWidth="0.8" />
      {/* interior with shelf */}
      <rect x="5.5" y="5.5" width="16" height="19" fill="#3b4148" />
      <rect x="5.5" y="14.5" width="16" height="1" fill="#8a939e" />
      {/* open door, swung to the left */}
      <path d="M3 3.5 L0.8 5 V26 L3 27 Z" fill="#9aa3ad" stroke="#4a525c" strokeWidth="0.6" />
      {/* feet */}
      <rect x="4" y="27" width="3" height="1.6" fill="#4a525c" />
      <rect x="20" y="27" width="3" height="1.6" fill="#4a525c" />
      {/* coins on the shelves */}
      {coinStack(10, 13.2, 4)}
      {coinStack(17, 13.2, 3)}
      {coinStack(10, 23, 3)}
      {/* coin stacks in front */}
      {coinStack(22, 29, 5)}
      {coinStack(28, 29.5, 4)}
    </svg>
  )
}

/** Cardboard boxes stacked on a wooden pallet (Formiranje paleta). */
export function PalletIcon() {
  const box = (x: number, y: number, w: number, h: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={w} height={h} fill="#c8955c" stroke="#7a5228" strokeWidth="0.7" />
      <rect x={x + w / 2 - 1} y={y} width="2" height={h} fill="#e0b98a" />
      <rect x={x + 1.5} y={y + 1.5} width="3" height="2" fill="#f1e2c8" />
    </g>
  )
  return (
    <svg {...svgProps}>
      {/* pallet: top deck, blocks, bottom deck */}
      <rect x="2" y="23" width="28" height="2" fill="#b98a4e" stroke="#6e4a1f" strokeWidth="0.5" />
      <rect x="3" y="25" width="3" height="2.5" fill="#8f6631" />
      <rect x="14.5" y="25" width="3" height="2.5" fill="#8f6631" />
      <rect x="26" y="25" width="3" height="2.5" fill="#8f6631" />
      <rect x="2" y="27.5" width="28" height="1.8" fill="#b98a4e" stroke="#6e4a1f" strokeWidth="0.5" />
      {/* boxes */}
      {box(3, 14, 12, 9)}
      {box(16, 14, 12, 9)}
      {box(9, 5, 12, 9)}
    </svg>
  )
}

/** Red curved "go back" arrow (Nazad on module screens). */
export function BackArrowIcon() {
  const id = useId()
  return (
    <svg {...svgProps}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff6b5a" />
          <stop offset="1" stopColor="#b3120a" />
        </linearGradient>
      </defs>
      <path
        d="M27 29c1.5-9-3-16-12-16V7L3 16l12 9v-6c6 0 10 3 12 10z"
        fill={`url(#${id})`}
        stroke="#7a0c06"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  )
}
