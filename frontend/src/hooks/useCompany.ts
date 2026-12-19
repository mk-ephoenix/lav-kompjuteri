import { useSyncExternalStore } from 'react'
import { listSettings } from '../api/app'
import { companyFromSettings, EMPTY_COMPANY, type Company } from '../utils/company'

// The company's details (utils/company.ts), loaded from the settings once and
// shared by every screen and printout. Empty until loaded (or if loading
// fails); Podaci o firmi calls setCompany after saving, so everything that
// shows them follows at once.

interface CompanyState {
  company: Company
  /** False until the settings have been read once. */
  loaded: boolean
}

let state: CompanyState = { company: EMPTY_COMPANY, loaded: false }
let pending: Promise<void> | null = null
const listeners = new Set<() => void>()

function publish(company: Company) {
  state = { company, loaded: true }
  for (const listener of listeners) listener()
}

function load() {
  pending ??= listSettings().then(
    // A save that finished first (setCompany) is newer than this read.
    (settings) => {
      if (!state.loaded) publish(companyFromSettings(settings))
    },
    () => {
      // Shown empty; the next screen that asks tries again.
      pending = null
    },
  )
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!state.loaded) load()
  return () => {
    listeners.delete(listener)
  }
}

export function useCompany(): Company {
  return useSyncExternalStore(subscribe, () => state).company
}

/** The company and whether it has loaded (e.g. to tell "not entered yet" from "loading"). */
export function useCompanyState(): CompanyState {
  return useSyncExternalStore(subscribe, () => state)
}

/** After company settings were saved: every screen shows them. Fields not given keep their current value. */
export function setCompany(changes: Partial<Company>): void {
  publish({ ...state.company, ...changes })
}
