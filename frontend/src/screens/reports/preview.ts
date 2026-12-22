import { PREVIEW_MESSAGE } from '../../components/PreviewNotice'
import type { Status } from '../../components/ScreenChrome'

/** What the preview's load / print / export buttons show (COMMON.md, "UI Previews"). */
export const PREVIEW_STATUS: Status = { kind: 'info', text: PREVIEW_MESSAGE }

/** Od after do (DESCRIPTION.md, "Data & Rules"). */
export const PERIOD_ERROR: Status = { kind: 'error', text: 'Datum od ne može biti posle datuma do.' }

/** 1 January of the current year to today ("YYYY-MM-DD"). */
export function defaultPeriod(today: string) {
  return { from: `${today.slice(0, 4)}-01-01`, to: today }
}
