import { useSyncExternalStore } from 'react'

// Minimal hash routing (#/suppliers) instead of a router package: the app has
// a handful of flat screens, and the hash keeps the browser's Back button and
// reloads working without server rewrite rules.

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

const getHash = () => window.location.hash

/** The current route without "#/", e.g. "suppliers"; "" is the home screen. */
export function useHashRoute(): string {
  return useSyncExternalStore(subscribe, getHash).replace(/^#\/?/, '')
}

export function navigate(route: string): void {
  window.location.hash = `/${route}`
}
