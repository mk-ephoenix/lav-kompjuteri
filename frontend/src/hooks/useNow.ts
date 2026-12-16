import { useEffect, useState } from 'react'

/**
 * Current time, refreshed every `intervalMs` milliseconds. Ticks are aligned to
 * whole multiples of `intervalMs` so a clock's second hand doesn't skip or stall.
 */
export function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    let intervalId: number | undefined
    const timeoutId = window.setTimeout(
      () => {
        setNow(new Date())
        intervalId = window.setInterval(() => setNow(new Date()), intervalMs)
      },
      intervalMs - (Date.now() % intervalMs),
    )
    return () => {
      window.clearTimeout(timeoutId)
      window.clearInterval(intervalId)
    }
  }, [intervalMs])

  return now
}
