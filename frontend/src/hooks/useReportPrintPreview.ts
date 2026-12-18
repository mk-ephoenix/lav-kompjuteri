import { useEffect } from 'react'
import { setPrintPreviewOpen } from '../api/app'

/**
 * Tells the Go side while the print preview is open (any print: Štampaj,
 * the grid's Print..., Ctrl+P), so closing the app then warns that it closes
 * the whole app, not just the preview (docs/screens/COMMON.md, "Window").
 * Used once, in App.
 */
export function useReportPrintPreview() {
  useEffect(() => {
    const report = (open: boolean) => () => {
      // Only changes the wording of the close question; nothing to show if it fails.
      setPrintPreviewOpen(open).catch(() => {})
    }
    const opened = report(true)
    const closed = report(false)
    window.addEventListener('beforeprint', opened)
    window.addEventListener('afterprint', closed)
    return () => {
      window.removeEventListener('beforeprint', opened)
      window.removeEventListener('afterprint', closed)
    }
  }, [])
}
