import { useEffect, useState } from 'react'
import { getVersion } from '../api/app'

// The running app's version for the footers and O programu, loaded once and
// shared by every screen. Empty until it has loaded (or outside the Wails
// window, e.g. `npm run dev` in a browser).

let cached: string | null = null
let pending: Promise<string> | null = null

function loadVersion(): Promise<string> {
  pending ??= getVersion()
    .then((v) => (cached = v))
    .catch(() => (cached = ''))
  return pending
}

export function useAppVersion(): string {
  const [version, setVersion] = useState(cached ?? '')
  useEffect(() => {
    if (cached !== null) return
    let active = true
    void loadVersion().then((v) => {
      if (active) setVersion(v)
    })
    return () => {
      active = false
    }
  }, [])
  return version
}
