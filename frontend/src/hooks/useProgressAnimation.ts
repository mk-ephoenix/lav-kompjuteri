import { useCallback, useEffect, useRef, useState } from 'react'

// A pretend progress for UI previews: `start` runs the value from 0 to 100
// over `duration` ms (eased, with requestAnimationFrame), then calls
// `onDone`. Calling `start` again restarts from 0. With "reduce motion" set
// in Windows the value jumps straight to 100.

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

export function useProgressAnimation(duration = 2500) {
  const [value, setValue] = useState(0)
  const [running, setRunning] = useState(false)
  const frame = useRef<number | null>(null)

  const stop = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
  }

  useEffect(() => stop, [])

  const start = useCallback(
    (onDone: () => void) => {
      stop()
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setValue(100)
        setRunning(false)
        onDone()
        return
      }
      setValue(0)
      setRunning(true)
      const begin = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, (now - begin) / duration)
        setValue(easeInOut(t) * 100)
        if (t < 1) {
          frame.current = requestAnimationFrame(tick)
        } else {
          frame.current = null
          setRunning(false)
          onDone()
        }
      }
      frame.current = requestAnimationFrame(tick)
    },
    [duration],
  )

  return { value, running, start }
}
