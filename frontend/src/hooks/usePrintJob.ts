import { useCallback, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

/**
 * What a module screen prints instead of itself (docs/screens/COMMON.md,
 * "Printing"). `print(job)` renders the job, then opens the print dialog;
 * after printing the job is cleared, so Ctrl+P prints the screen again.
 * Render `job` inside `<section className="screen__print">`.
 */
export function usePrintJob<J>(): [job: J | null, print: (job: J) => void] {
  const [job, setJob] = useState<J | null>(null)

  useEffect(() => {
    const clear = () => setJob(null)
    window.addEventListener('afterprint', clear)
    return () => window.removeEventListener('afterprint', clear)
  }, [])

  // Stable, so a screen can print from an effect.
  const print = useCallback((next: J) => {
    // The printout must be in the DOM before the dialog takes its snapshot.
    flushSync(() => setJob(next))
    window.print()
  }, [])

  return [job, print]
}
