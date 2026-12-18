// Width and line count for a DataGrid column whose header label comes from
// data (e.g. a fruit name), so it can't be sized by hand.

/** Header font, as in DataGrid.css (`.data-grid__table th`). */
const HEADER_FONT = "700 14px 'Segoe UI', system-ui, sans-serif"
/** Cell padding, button padding, gap and the 🔍 button beside the label (DataGrid.css). */
const HEADER_OVERHEAD = 30
/** The ▲ / ▼ sort mark with its margin; it must fit on the label's last line. */
const SORT_MARK_WIDTH = 10
/** How much wider than its usual width a column may grow before a third line is used. */
const MAX_GROWTH = 1.3

let context: CanvasRenderingContext2D | null | undefined

function textWidth(text: string): number {
  if (context === undefined) {
    context = document.createElement('canvas').getContext('2d')
    if (context) context.font = HEADER_FONT
  }
  // Without a canvas, a rough average of the header font.
  return context ? context.measureText(text).width : text.length * 8
}

/** Lines the label wraps onto (at spaces) in `available` px, the sort mark on the last one. */
function linesNeeded(words: string[], available: number): number {
  const space = textWidth(' ')
  let lines = 1
  let line = 0
  for (const word of words) {
    const w = textWidth(word)
    if (line > 0 && line + space + w > available) {
      lines++
      line = w
    } else {
      line += (line > 0 ? space : 0) + w
    }
    if (w > available) return Infinity
  }
  return line + SORT_MARK_WIDTH > available ? lines + 1 : lines
}

/** Narrowest column width (rounded up to 5 px) that shows the label on at most `lines` lines. */
function minWidth(words: string[], lines: number): number {
  let low = 0
  let high = Math.ceil(textWidth(words.join(' ')) + SORT_MARK_WIDTH) + 1
  while (low < high) {
    const mid = Math.floor((low + high) / 2)
    if (linesNeeded(words, mid) <= lines) high = mid
    else low = mid + 1
  }
  return Math.ceil((low + HEADER_OVERHEAD) / 5) * 5
}

/**
 * The column keeps `width` while the label fits on two lines. A longer label
 * widens it by up to 30 % to stay on two lines; when even that isn't enough,
 * the label takes three lines (and the column only widens if one word needs it).
 */
export function fitHeader(label: string, width: number): { width: number; headerLines?: number } {
  const words = label.split(/\s+/).filter(Boolean)
  if (words.length === 0) return { width }
  const twoLines = minWidth(words, 2)
  if (twoLines <= width) return { width }
  if (twoLines <= width * MAX_GROWTH) return { width: twoLines }
  return { width: Math.max(width, minWidth(words, 3)), headerLines: 3 }
}
