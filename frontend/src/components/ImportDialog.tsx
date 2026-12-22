import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { openImportFile, parseImportText } from '../api/tableImport'
import { errorMessage } from '../hooks/useRecordList'
import { foldHeader } from '../utils/importValues'
import { DataGrid, type GridColumn } from './DataGrid'
import { ActionButton, PrintedList, StatusLine, type PrintColumn, type Status } from './ScreenChrome'
import './ImportDialog.css'

// Importing many records from a table (e.g. "Uvoz isplata"): a file
// (.xlsx / .csv / .txt, read by Go) or a table pasted from Excel, Word, a web
// page… The first row holds the headers; each column is matched to a field by
// its header and can be changed or skipped. The preview shows every row with
// its problem; "Uvezi" saves the valid ones. What the fields are, how a row is
// checked and how records are saved is given by the screen.

/** A field a column can be imported into. */
export interface ImportField {
  /** English id, the key in the cells given to `convert`. */
  id: string
  /** Shown in the column dropdown and the preview header, e.g. "Šifra". */
  label: string
  /** Header names that pick this field, matched ignoring case, diacritics, spaces and punctuation. */
  aliases: readonly string[]
  /** A column must be imported into it. */
  required?: boolean
  /** Width of its preview column in px (default 120). */
  width?: number
  align?: 'right'
}

/** One row checked by the screen: the record to save, or its problem. */
export type ImportCheck<R> = { record: R } | { error: string }

interface ImportDialogProps<R> {
  title: string
  icon: ReactNode
  fields: readonly ImportField[]
  /** Checks one row; `cells` has the text of each imported field ('' if the cell is empty, absent if no column). */
  convert: (cells: Readonly<Record<string, string>>) => ImportCheck<R>
  /**
   * What makes two records the same. A valid row whose key repeats an earlier
   * valid row of the same table is skipped with `Isto kao red <n>.`
   */
  duplicateKey?: (record: R) => string
  /**
   * Saves the valid records (`skipped` rows had problems). Rejecting shows the
   * error in the dialog; a "Red n: …" message (n counting `records` from 1) is
   * turned into the row number of the table.
   */
  onImport: (records: R[], skipped: number) => Promise<void>
  onClose: () => void
  /** Prints the preview (rendered by the screen's print job). */
  onPrint: (content: ReactNode) => void
}

const SKIP = ''
const PASTED = 'Nalepljena tabela'

interface PreviewRow<R> {
  /** Row number in the table (the header is row 1). */
  line: number
  cells: Record<string, string>
  record: R | null
  error: string
}

/** Each column's field id (or SKIP), matched by header; a field goes to its first column only. */
function matchHeaders(headers: string[], fields: readonly ImportField[]): string[] {
  const used = new Set<string>()
  return headers.map((header) => {
    const h = foldHeader(header)
    const field = fields.find(
      (f) => !used.has(f.id) && h !== '' && [f.label, ...f.aliases].some((name) => foldHeader(name) === h),
    )
    if (!field) return SKIP
    used.add(field.id)
    return field.id
  })
}

const previewKey = (r: PreviewRow<unknown>) => String(r.line)

export function ImportDialog<R>({ title, icon, fields, convert, duplicateKey, onImport, onClose, onPrint }: ImportDialogProps<R>) {
  const [table, setTable] = useState<{ source: string; rows: string[][] } | null>(null)
  const [mapping, setMapping] = useState<string[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState<'reading' | 'saving' | null>(null)
  const [status, setStatus] = useState<Status | null>(null)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  // Only the latest paste counts when several are being parsed.
  const pasteSeq = useRef(0)
  const boxRef = useRef<HTMLDivElement>(null)
  const textId = useId()

  useEffect(() => {
    boxRef.current?.querySelector<HTMLElement>('button')?.focus()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && busy !== 'saving') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, busy])

  const showTable = (source: string, rows: string[][]) => {
    setTable({ source, rows })
    setMapping(matchHeaders(rows[0] ?? [], fields))
    setSelectedKey(null)
    setStatus(null)
  }

  const openFile = async () => {
    if (busy) return
    setBusy('reading')
    setStatus(null)
    try {
      const read = await openImportFile()
      // Cancelled: keep what was there.
      if (read.fileName !== '') {
        pasteSeq.current++
        setText('')
        showTable(read.fileName, read.rows)
      }
    } catch (err) {
      setStatus({ kind: 'error', text: errorMessage(err, 'Fajl nije moguće pročitati.') })
    } finally {
      setBusy(null)
    }
  }

  const changeText = (value: string) => {
    setText(value)
    const seq = ++pasteSeq.current
    if (value.trim() === '') {
      setTable(null)
      setMapping([])
      return
    }
    parseImportText(value).then(
      (rows) => {
        if (seq === pasteSeq.current) showTable(PASTED, rows)
      },
      (err: unknown) => {
        if (seq === pasteSeq.current) setStatus({ kind: 'error', text: errorMessage(err, 'Tabelu nije moguće pročitati.') })
      },
    )
  }

  /** Picking a field for a column takes it away from any other column. */
  const mapColumn = (column: number, fieldId: string) =>
    setMapping((m) => m.map((f, i) => (i === column ? fieldId : fieldId !== SKIP && f === fieldId ? SKIP : f)))

  const headers = table?.rows[0] ?? []
  const missing = fields.filter((f) => f.required && !mapping.includes(f.id))
  const mapped = fields.filter((f) => mapping.includes(f.id))

  const preview: PreviewRow<R>[] = []
  if (table && missing.length === 0) {
    const seen = new Map<string, number>()
    table.rows.forEach((row, index) => {
      if (index === 0 || row.every((cell) => cell.trim() === '')) return
      const cells: Record<string, string> = {}
      mapping.forEach((fieldId, column) => {
        if (fieldId !== SKIP) cells[fieldId] = (row[column] ?? '').trim()
      })
      const check = convert(cells)
      const line = index + 1
      let record = 'record' in check ? check.record : null
      let error = 'error' in check ? check.error : ''
      if (record !== null && duplicateKey) {
        const key = duplicateKey(record)
        const first = seen.get(key)
        if (first === undefined) seen.set(key, line)
        else {
          record = null
          error = `Isto kao red ${first}.`
        }
      }
      preview.push({ line, cells, record, error })
    })
  }
  const valid = preview.filter((r) => r.record !== null)
  const skipped = preview.length - valid.length

  const columns: GridColumn<PreviewRow<R>>[] = [
    { id: 'line', label: 'Red', width: 55, align: 'right', value: (r) => String(r.line), sortValue: (r) => r.line },
    ...mapped.map(
      (f): GridColumn<PreviewRow<R>> => ({
        id: f.id,
        label: f.label,
        width: f.width ?? 120,
        align: f.align,
        value: (r) => r.cells[f.id] ?? '',
      }),
    ),
    {
      id: 'error',
      label: 'Greška',
      value: (r) => r.error,
      render: (r) => <span className="import-dialog__error">{r.error}</span>,
    },
  ]

  const printPreview = (rows: PreviewRow<R>[]) => {
    const printColumns: PrintColumn<PreviewRow<R>>[] = columns.map((c) => ({
      label: c.label,
      value: c.value,
      numeric: c.align === 'right',
    }))
    onPrint(<PrintedList title={title} columns={printColumns} rows={rows} getKey={previewKey} />)
  }

  const runImport = async () => {
    if (busy || valid.length === 0) return
    setBusy('saving')
    setStatus(null)
    try {
      await onImport(
        valid.flatMap((r) => (r.record === null ? [] : [r.record])),
        skipped,
      )
    } catch (err) {
      const message = errorMessage(err, 'Čuvanje nije uspelo.')
      // "Red n" counts the rows sent; show the table's row number instead.
      const m = /^Red (\d+): (.*)$/s.exec(message)
      const line = m ? valid[Number(m[1]) - 1]?.line : undefined
      setStatus({ kind: 'error', text: m && line !== undefined ? `Red ${line}: ${m[2]}` : message })
      setBusy(null)
    }
  }

  let summary = ''
  if (busy === 'reading') summary = 'Učitavanje…'
  else if (!table) summary = ''
  else if (missing.length > 0) summary = `Izaberite kolonu za: ${missing.map((f) => f.label).join(', ')}.`
  else if (preview.length === 0) summary = 'Tabela nema redova.'
  else summary = `Ispravnih redova: ${valid.length}, sa greškom: ${skipped}.`

  return (
    <div className="import-dialog" role="presentation">
      <div ref={boxRef} className="import-dialog__box" role="dialog" aria-modal="true" aria-label={title}>
        <header className="import-dialog__header">
          <span className="import-dialog__icon" aria-hidden="true">
            {icon}
          </span>
          <h2>{title}</h2>
        </header>

        <div className="import-dialog__body">
          <div className="import-dialog__sources">
            <div className="import-dialog__file">
              <button type="button" onClick={openFile} disabled={busy !== null}>
                Otvori fajl…
              </button>
              <span className="import-dialog__source">{table?.source ?? ''}</span>
            </div>
            <div className="import-dialog__paste">
              <label htmlFor={textId}>Nalepite tabelu ovde (Ctrl+V)</label>
              <textarea
                id={textId}
                value={text}
                spellCheck={false}
                disabled={busy !== null}
                onChange={(e) => changeText(e.target.value)}
              />
            </div>
          </div>
          <p className="import-dialog__hint">Excel (.xlsx), .csv i .txt; stari .xls sačuvajte kao .xlsx ili nalepite.</p>

          {headers.length > 0 && (
            <fieldset className="import-dialog__mapping">
              <legend>Kolone</legend>
              {headers.map((header, column) => (
                // Columns have no ids; their position is their identity.
                <label key={column}>
                  <span className="import-dialog__header-name">{header || `Kolona ${column + 1}`}</span>
                  <select value={mapping[column] ?? SKIP} onChange={(e) => mapColumn(column, e.target.value)}>
                    {fields.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                    <option value={SKIP}>Preskoči</option>
                  </select>
                </label>
              ))}
            </fieldset>
          )}

          <p className={`import-dialog__summary${missing.length > 0 && table ? ' is-error' : ''}`} aria-live="polite">
            {summary}
          </p>

          <div className="import-dialog__grid">
            <DataGrid
              label="Pregled uvoza"
              columns={columns}
              rows={preview}
              getRowKey={previewKey}
              selectedKey={selectedKey}
              onSelect={(r) => setSelectedKey(previewKey(r))}
              exportName="uvoz"
              xmlNames={{ root: 'import', row: 'row' }}
              onPrint={printPreview}
              onMessage={(kind, msg) => setStatus({ kind, text: msg })}
            />
          </div>
        </div>

        <footer className="import-dialog__footer">
          <ActionButton
            icon="✔"
            label="Uvezi"
            primary
            onClick={runImport}
            disabled={busy !== null || valid.length === 0}
          />
          <ActionButton icon="✖" label="Otkaži" danger onClick={onClose} disabled={busy === 'saving'} />
          <StatusLine status={status} />
        </footer>
      </div>
    </div>
  )
}
