import type { ReactNode } from 'react'

/** One entry in a top-menu dropdown. */
export interface MenuItem {
  id: string
  label: string
  /** Present when the item opens a submenu (shown with ▸). May be empty while not yet specified. */
  items?: MenuItem[]
}

/** One top-level menu in the menu bar (e.g. "Šifarnik"). */
export interface Menu {
  id: string
  label: string
  items: MenuItem[]
}

/** A big shortcut button on the home screen. */
export interface HomeAction {
  id: string
  label: string
  /** Decorative icon shown left of the label: an emoji or an SVG element. */
  icon: ReactNode
}
