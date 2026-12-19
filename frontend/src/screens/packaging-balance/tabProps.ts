import type { ReactNode } from 'react'
import { PREVIEW_MESSAGE } from '../../components/PreviewNotice'
import type { Status } from '../../components/ScreenChrome'

/** What every tab gets from the screen: its own status message (COMMON, Tabs). */
export interface TabProps {
  status: Status | null
  onStatus: (status: Status | null) => void
  /** Prints a document instead of the screen (usePrintJob). */
  print: (document: ReactNode) => void
}

/** What a preview button shows instead of loading, saving, deleting or printing. */
export const previewStatus: Status = { kind: 'info', text: PREVIEW_MESSAGE }
