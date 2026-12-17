import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { ContextMenu, type ContextMenuItem } from './ContextMenu'
import { downloadFile, toHtmlDocument, toTsv, toXml, type TableData } from '../utils/exportTable'
import { foldForSearch } from '../utils/text'
import './DataGrid.css'

export interface GridColumn<T> {
  /** English id; also the element name in the XML export. */
  id: string
  label: string
  /**
   * Column width in px. Leave it out on one column to let that column take
   * the grid's leftover width (at least FILL_MIN_WIDTH), so no empty strip
   * is left after the last column.
   */
  width?: number
  /** Text used for search, copy, export and (unless sortValue is set) sorting. */
  value: (row: T) => string
  /** What the cell shows, when it should not be the plain value (e.g. a checkbox). */
  render?: (row: T) => ReactNode
  /** Sort key, e.g. the number behind a formatted "1,200.00". */
  sortValue?: (row: T) => number
  align?: 'right' | 'center'
}

interface DataGridProps<T> {
  /** Accessible name of the table, e.g. "Dobavljači". */
  label: string
  columns: GridColumn<T>[]
  rows: T[]
  getRowKey: (row: T) => string
  selectedKey: string | null
  onSelect: (row: T) => void
  /** Base name of exported files, without extension. */
  exportName: string
  /** Element names for the XML export, e.g. { root: 'suppliers', row: 'supplier' }. */
  xmlNames: { root: string; row: string }
  /** Prints the rows currently shown (after filtering). */
  onPrint: (rows: T[]) => void
  /** Short feedback for the user, e.g. after copying. */
  onMessage: (kind: 'info' | 'error', text: string) => void
  /** Told the rows on screen after the column searches whenever they change. */
  onShownRowsChange?: (rows: T[]) => void
  /**
   * Keys of rows ticked in the checkbox column. The column is shown only when
   * this and onCheckedChange are given. Space ticks the selected row.
   */
  checkedKeys?: ReadonlySet<string>
  onCheckedChange?: (keys: ReadonlySet<string>) => void
}

type MenuPosition = { x: number; y: number }

type SortState = { id: string; direction: 'asc' | 'desc' }

// Serbian alphabetical order; digits compare as numbers ("57" before "300084").
const collator = new Intl.Collator('sr-Latn', { numeric: true, sensitivity: 'base' })

/**
 * Desktop-style data grid: sticky green header with a search (🔍) per column,
 * click a header to sort (again to reverse), striped rows, click or ↑/↓ to select, and a right-click menu for copying,
 * exporting, choosing columns and printing.
 */
export function DataGrid<T>({
  label,
  columns,
  rows,
  getRowKey,
  selectedKey,
  onSelect,
  exportName,
  xmlNames,
  onPrint,
  onMessage,
  onShownRowsChange,
  checkedKeys,
  onCheckedChange,
}: DataGridProps<T>) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [openFilters, setOpenFilters] = useState<ReadonlySet<string>>(new Set())
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set())
  // null = the order the rows came in.
  const [sort, setSort] = useState<SortState | null>(null)
  const [menu, setMenu] = useState<MenuPosition | null>(null)
  const closeMenu = useCallback(() => setMenu(null), [])

  const visibleColumns = columns.filter((c) => !hidden.has(c.id))

  const shownRows = useMemo(() => {
    const active = columns
      .map((c) => ({ column: c, needle: foldForSearch(filters[c.id] ?? '').trim() }))
      .filter((f) => f.needle !== '')
    const filtered =
      active.length === 0
        ? rows
        : rows.filter((row) =>
            active.every(({ column, needle }) => foldForSearch(column.value(row)).includes(needle)),
          )
    const sortColumn = sort && columns.find((c) => c.id === sort.id)
    if (!sort || !sortColumn) return filtered
    const sign = sort.direction === 'asc' ? 1 : -1
    const { sortValue } = sortColumn
    return [...filtered].sort((a, b) =>
      sign * (sortValue ? sortValue(a) - sortValue(b) : collator.compare(sortColumn.value(a), sortColumn.value(b))),
    )
  }, [rows, columns, filters, sort])

  const toggleSort = (id: string) =>
    setSort((s) => (s?.id === id && s.direction === 'asc' ? { id, direction: 'desc' } : { id, direction: 'asc' }))

  useEffect(() => {
    onShownRowsChange?.(shownRows)
  }, [shownRows, onShownRowsChange])

  const selectedRow = shownRows.find((r) => getRowKey(r) === selectedKey) ?? null

  // Keep the selected row in view (after ↑/↓, or when a saved row moves).
  useEffect(() => {
    if (selectedKey === null) return
    scrollRef.current
      ?.querySelector(`tr[data-key="${CSS.escape(selectedKey)}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [selectedKey])

  const toggleFilter = (id: string) => {
    const next = new Set(openFilters)
    if (next.has(id)) {
      next.delete(id)
      setFilters((f) => ({ ...f, [id]: '' }))
    } else {
      next.add(id)
    }
    setOpenFilters(next)
  }

  const toggleColumn = (id: string) => {
    const next = new Set(hidden)
    if (next.has(id)) {
      next.delete(id)
    } else {
      next.add(id)
      // A hidden column's search box is gone, so its filter must go too.
      if (openFilters.has(id)) toggleFilter(id)
      if (sort?.id === id) setSort(null)
    }
    setHidden(next)
  }

  const tableData = (data: T[]): TableData => ({
    headers: visibleColumns.map((c) => c.label),
    keys: visibleColumns.map((c) => c.id),
    rows: data.map((row) => visibleColumns.map((c) => c.value(row))),
  })

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text)
      onMessage('info', done)
    } catch {
      onMessage('error', 'Kopiranje nije uspelo.')
    }
  }

  const checkable = checkedKeys !== undefined && onCheckedChange !== undefined
  const shownChecked = checkable ? shownRows.filter((r) => checkedKeys.has(getRowKey(r))).length : 0
  const allShownChecked = shownRows.length > 0 && shownChecked === shownRows.length

  const setChecked = (keys: string[], checked: boolean) => {
    if (!checkable) return
    const next = new Set(checkedKeys)
    for (const key of keys) {
      if (checked) next.add(key)
      else next.delete(key)
    }
    onCheckedChange(next)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || shownRows.length === 0) return
    if (e.key === ' ' && checkable && selectedKey !== null && selectedRow) {
      e.preventDefault()
      setChecked([selectedKey], !checkedKeys.has(selectedKey))
      return
    }
    const index = selectedRow ? shownRows.indexOf(selectedRow) : -1
    const last = shownRows.length - 1
    const target =
      e.key === 'ArrowDown' ? Math.min(index + 1, last)
      : e.key === 'ArrowUp' ? Math.max(index - 1, 0)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? last
      : null
    if (target === null) return
    e.preventDefault()
    onSelect(shownRows[target])
  }

  const onContextMenu = (e: MouseEvent<HTMLDivElement>) => {
    e.preventDefault()
    const tr = (e.target as HTMLElement).closest<HTMLElement>('tr[data-key]')
    const row = tr && shownRows.find((r) => getRowKey(r) === tr.dataset.key)
    if (row) onSelect(row)
    // Opened from the keyboard (menu key) there is no pointer position.
    const box = e.currentTarget.getBoundingClientRect()
    setMenu(e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : { x: box.left + 40, y: box.top + 40 })
  }

  const menuItems: ContextMenuItem[] = [
    { id: 'cut', label: 'Cut', icon: '✂️', disabled: true },
    {
      id: 'copy-row',
      label: 'Copy row',
      icon: '📄',
      disabled: !selectedRow,
      onSelect: () => selectedRow && copy(toTsv(tableData([selectedRow]), false), 'Red je kopiran.'),
    },
    {
      id: 'copy-all',
      label: 'Copy All',
      icon: '📑',
      onSelect: () => copy(toTsv(tableData(shownRows), true), 'Tabela je kopirana.'),
    },
    { id: 'paste', label: 'Paste', icon: '📋', disabled: true },
    {
      id: 'export-excel',
      label: 'Export table to Excel...',
      icon: '📗',
      separatorBefore: true,
      onSelect: () =>
        downloadFile(`${exportName}.xls`, toHtmlDocument(label, tableData(shownRows)), 'application/vnd.ms-excel'),
    },
    {
      id: 'export-word',
      label: 'Export table to Word...',
      icon: '📘',
      onSelect: () =>
        downloadFile(`${exportName}.doc`, toHtmlDocument(label, tableData(shownRows)), 'application/msword'),
    },
    {
      id: 'export-xml',
      label: 'Export table to XML...',
      icon: '🧾',
      onSelect: () =>
        downloadFile(
          `${exportName}.xml`,
          toXml(xmlNames.root, xmlNames.row, tableData(shownRows)),
          'application/xml',
        ),
    },
    {
      id: 'select-columns',
      label: 'Select columns...',
      icon: '▦',
      separatorBefore: true,
      items: columns.map((c) => ({
        id: c.id,
        label: c.label,
        checked: !hidden.has(c.id),
        // At least one column must stay visible.
        disabled: !hidden.has(c.id) && visibleColumns.length === 1,
        onSelect: () => toggleColumn(c.id),
      })),
    },
    { id: 'print', label: 'Print...', icon: '🖨️', onSelect: () => onPrint(shownRows) },
    { id: 'charts', label: 'Charts...', icon: '📊', disabled: true },
    { id: 'background-color', label: 'Background color', separatorBefore: true, disabled: true, items: [] },
  ]

  const CHECK_WIDTH = 32
  // Narrow last header cell holding the table options button (⧉), as in the old app.
  const TOOL_WIDTH = 28
  const FILL_MIN_WIDTH = 150
  const fills = visibleColumns.some((c) => c.width === undefined)
  const tableWidth = visibleColumns.reduce(
    (sum, c) => sum + (c.width ?? FILL_MIN_WIDTH),
    (checkable ? CHECK_WIDTH : 0) + TOOL_WIDTH,
  )

  return (
    <div className="data-grid">
      <div
        ref={scrollRef}
        className="data-grid__scroll"
        tabIndex={0}
        role="region"
        aria-label={label}
        onKeyDown={onKeyDown}
        onContextMenu={onContextMenu}
      >
        <table
          className="data-grid__table"
          style={fills ? { width: '100%', minWidth: tableWidth } : { width: tableWidth }}
        >
          <colgroup>
            {checkable && <col style={{ width: CHECK_WIDTH }} />}
            {visibleColumns.map((c) => (
              <col key={c.id} style={c.width === undefined ? undefined : { width: c.width }} />
            ))}
            <col style={{ width: TOOL_WIDTH }} />
          </colgroup>
          <thead>
            <tr>
              {checkable && (
                <th scope="col" className="data-grid__check">
                  <input
                    type="checkbox"
                    aria-label="Označi sve prikazane redove"
                    title="Označi sve"
                    checked={allShownChecked}
                    ref={(el) => {
                      if (el) el.indeterminate = shownChecked > 0 && !allShownChecked
                    }}
                    disabled={shownRows.length === 0}
                    onChange={() => setChecked(shownRows.map(getRowKey), !allShownChecked)}
                  />
                </th>
              )}
              {visibleColumns.map((c) => {
                const filterOpen = openFilters.has(c.id)
                return (
                  <th
                    key={c.id}
                    scope="col"
                    aria-sort={
                      sort?.id === c.id ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined
                    }
                  >
                    <div className="data-grid__heading">
                      <button
                        type="button"
                        className="data-grid__sort"
                        title="Sortiraj"
                        onClick={() => toggleSort(c.id)}
                      >
                        {c.label}
                        {sort?.id === c.id && (
                          <span className="data-grid__sort-mark" aria-hidden="true">
                            {sort.direction === 'asc' ? '▲' : '▼'}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        className={`data-grid__search${filterOpen ? ' is-active' : ''}`}
                        aria-label={`Pretraga: ${c.label}`}
                        aria-expanded={filterOpen}
                        onClick={() => toggleFilter(c.id)}
                      >
                        🔍
                      </button>
                    </div>
                    {filterOpen && (
                      <input
                        className="data-grid__filter"
                        type="search"
                        aria-label={`Traži po koloni ${c.label}`}
                        // Shown only after a click on 🔍, so moving focus here is expected.
                        autoFocus
                        value={filters[c.id] ?? ''}
                        onChange={(e) => setFilters((f) => ({ ...f, [c.id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key !== 'Escape') return
                          const searchButton = e.currentTarget
                            .closest('th')
                            ?.querySelector<HTMLButtonElement>('.data-grid__search')
                          toggleFilter(c.id)
                          searchButton?.focus()
                        }}
                      />
                    )}
                  </th>
                )
              })}
              <th className="data-grid__tool-cell">
                <button
                  type="button"
                  className="data-grid__tool"
                  aria-label="Opcije tabele"
                  title="Opcije tabele"
                  // Keep the menu's outside-click handler from closing it first, so the button toggles it.
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    const box = e.currentTarget.getBoundingClientRect()
                    setMenu((open) => (open ? null : { x: box.left, y: box.bottom }))
                  }}
                >
                  ⧉
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {shownRows.map((row) => {
              const key = getRowKey(row)
              return (
                <tr
                  key={key}
                  data-key={key}
                  className={key === selectedKey ? 'is-selected' : undefined}
                  aria-current={key === selectedKey ? 'true' : undefined}
                  onClick={() => onSelect(row)}
                >
                  {checkable && (
                    <td className="data-grid__check">
                      <input
                        type="checkbox"
                        aria-label={`Označi red ${visibleColumns.slice(0, 2).map((c) => c.value(row)).join(' ')}`}
                        checked={checkedKeys.has(key)}
                        // Ticking a row does not select it (and load it into a form).
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setChecked([key], e.target.checked)}
                      />
                    </td>
                  )}
                  {visibleColumns.map((c) => (
                    <td key={c.id} className={c.align && `data-grid__cell--${c.align}`}>
                      {c.render ? c.render(row) : c.value(row)}
                    </td>
                  ))}
                  <td className="data-grid__tool-cell" />
                </tr>
              )
            })}
            {shownRows.length === 0 && (
              <tr>
                <td className="data-grid__empty" colSpan={visibleColumns.length + (checkable ? 1 : 0) + 1}>
                  Nema podataka.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {/* Announces the row chosen with ↑/↓ (focus stays on the scroll area). */}
      <p className="visually-hidden" aria-live="polite">
        {selectedRow ? `Izabran red: ${visibleColumns.slice(0, 2).map((c) => c.value(selectedRow)).join(' ')}` : ''}
      </p>
      {menu && (
        <ContextMenu x={menu.x} y={menu.y} label="Meni tabele" items={menuItems} onClose={closeMenu} />
      )}
    </div>
  )
}
