/** A table ready for copying/exporting: header labels, XML element names and cell text. */
export interface TableData {
  headers: string[]
  /** One element name per column, used by the XML export. */
  keys: string[]
  rows: string[][]
}

const escapeMarkup = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const tsvCell = (text: string) => text.replace(/[\t\r\n]+/g, ' ')

/** Tab-separated text, the format spreadsheets accept on paste. */
export function toTsv(table: TableData, includeHeader: boolean): string {
  const lines = includeHeader ? [table.headers, ...table.rows] : table.rows
  return lines.map((cells) => cells.map(tsvCell).join('\t')).join('\r\n')
}

/**
 * An HTML document with one table. Excel and Word both open it (saved as .xls /
 * .doc); Excel warns that the format and extension differ, then shows it.
 * Cells are marked as text so Excel keeps leading zeros (e.g. in "Matični broj").
 */
export function toHtmlDocument(title: string, table: TableData): string {
  const textCell = ` style="mso-number-format:'\\@'"`
  const head = table.headers.map((h) => `<th>${escapeMarkup(h)}</th>`).join('')
  const body = table.rows
    .map((cells) => `<tr>${cells.map((c) => `<td${textCell}>${escapeMarkup(c)}</td>`).join('')}</tr>`)
    .join('\n')
  return `<html><head><meta charset="utf-8"><title>${escapeMarkup(title)}</title></head><body>
<table border="1"><thead><tr>${head}</tr></thead><tbody>
${body}
</tbody></table></body></html>`
}

export function toXml(root: string, row: string, table: TableData): string {
  const records = table.rows
    .map((cells) => {
      const fields = cells.map((c, i) => `    <${table.keys[i]}>${escapeMarkup(c)}</${table.keys[i]}>`)
      return `  <${row}>\n${fields.join('\n')}\n  </${row}>`
    })
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<${root}>\n${records}\n</${root}>\n`
}

/** Saves `content` as a file through the browser's download. */
export function downloadFile(fileName: string, content: string, mimeType: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: `${mimeType};charset=utf-8` }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // Some browsers start the download asynchronously; revoke a bit later.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
