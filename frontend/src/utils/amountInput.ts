import type { FocusEvent, KeyboardEvent, MouseEvent } from 'react'
import { formatAmountInput, formatSignedAmountInput } from './formatNumber'

// Event handlers for a money input (docs/screens/COMMON.md, "Money"):
// entering the field selects its whole text, so typing replaces "0.00";
// leaving it or pressing Enter rewrites the value with two decimals ("199" -> "199.00").
// TextField's `amount` prop uses them; spread them onto a plain <input> for the same behavior.
// `signed` allows a minus, for values like temperatures ("-18" -> "-18.00").
export function amountInputHandlers(onChange: (value: string) => void, { signed = false } = {}) {
  const format = signed ? formatSignedAmountInput : formatAmountInput
  return {
    onFocus: (e: FocusEvent<HTMLInputElement>) => {
      e.currentTarget.select()
      // A click focuses on mousedown; its mouseup would put the caret back. Keep the selection once.
      e.currentTarget.dataset.keepSelection = '1'
    },
    onMouseUp: (e: MouseEvent<HTMLInputElement>) => {
      if (e.currentTarget.dataset.keepSelection) {
        e.preventDefault()
        delete e.currentTarget.dataset.keepSelection
      }
    },
    onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
      delete e.currentTarget.dataset.keepSelection
      if (e.key === 'Enter') onChange(format(e.currentTarget.value))
    },
    onBlur: (e: FocusEvent<HTMLInputElement>) => {
      delete e.currentTarget.dataset.keepSelection
      onChange(format(e.currentTarget.value))
    },
  }
}
