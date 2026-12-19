import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { exportExcel } from '../api/tableExport'
import { ContextMenu, type ContextMenuItem } from './ContextMenu'
import { downloadFile, toHtmlDocument, toTsv, toXml, type TableData } from '../utils/exportTable'
import { fitHeader } from '../utils/headerFit'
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

/** A column as shown: its width fitted to its header label (utils/headerFit). */
type ShownColumn<T> = GridColumn<T> & { headerLines?: number }

interface DataGridProps<T> {
  /** Accessible name of the table, e.g. "Dobavljači". */
  label: string
  columns: GridColumn<T>[]
  rows: T[]
  getRowKey: (row: T) => string
  selectedKey: string | null
  onSelect: (row: T) => void
  /**
   * Double-click or Enter on a row: "use this one" (e.g. pick it in a lookup
   * dialog). Leave it out on screens where a click already loads the row.
   */
  onActivate?: (row: T) => void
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
  /**
   * Rows that belong to a record chosen elsewhere first (e.g. the items of the
   * note selected in another grid): red header instead of green, as in the old app.
   */
  detail?: boolean
  /**
   * Dark header (black-grey, white labels), as in the old app: results grids
   * (filled by a Prikaži / Sledi button, or reviewing saved documents) and the
   * grids a description names (docs/screens/COMMON.md, "Grid"). Wins over `detail`.
   */
  dark?: boolean
  /**
   * A fixed row under the scrolling rows, e.g. `UKUPNO` with the sum of a
   * column, as in the old app. `values` gets the rows shown after the column
   * searches and returns what to show under each column (by column id). The
   * label takes the cells left of the first column with a value.
   */
  totals?: GridTotals<T>
  /**
   * Collapsible row groups (docs/screens/COMMON.md, "Grid"): a full-width
   * heading row with a −/+ button above each group's rows. Leave it out for a
   * plain grid. Pass a stable object (a module constant or useMemo): a new one
   * on every render recomputes the rows and calls onShownRowsChange each time.
   */
  groupBy?: GridGroups<T>
}

export interface GridGroups<T> {
  /**
   * Rows with the same key form one group. Groups keep the order in which
   * their first row comes in `rows`; sorting by a column sorts inside each group.
   */
  key: (row: T) => string
  /** The heading's text (also in Copy All and the exports), from the group's rows shown (at least one). */
  label: (rows: T[]) => string
  /** Start with every group collapsed (+); by default they start expanded (−). */
  defaultCollapsed?: boolean
}

export interface GridTotals<T> {
  label: string
  values: (shownRows: T[]) => Partial<Record<string, ReactNode>>
}

type MenuPosition = { x: number; y: number }

type SortState = { id: string; direction: 'asc' | 'desc' }

// Serbian alphabetical order; digits compare as numbers ("57" before "300084").
const collator = new Intl.Collator('sr-Latn', { numeric: true, sensitivity: 'base' })

/**
 * Desktop-style data grid: green header (fixed above the scrolling rows) with a search (🔍) per column,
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
  onActivate,
  detail = false,
  dark = false,
  totals,
  groupBy,
}: DataGridProps<T>) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const headRef = useRef<HTMLDivElement>(null)
  const footRef = useRef<HTMLDivElement>(null)
  const bodyTableRef = useRef<HTMLTableElement>(null)
  // Width of the rows' vertical scrollbar; 0 while every row fits.
  const [scrollbarWidth, setScrollbarWidth] = useState(0)
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [openFilters, setOpenFilters] = useState<ReadonlySet<string>>(new Set())
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set())
  // null = the order the rows came in.
  const [sort, setSort] = useState<SortState | null>(null)
  const [menu, setMenu] = useState<MenuPosition | null>(null)
  // Groups whose state differs from groupBy.defaultCollapsed.
  const [toggledGroups, setToggledGroups] = useState<ReadonlySet<string>>(new Set())
  const closeMenu = useCallback(() => setMenu(null), [])

  // A label that doesn't fit on two lines widens its column a little, or takes three lines.
  const visibleColumns: ShownColumn<T>[] = columns
    .filter((c) => !hidden.has(c.id))
    .map((c) => (c.width === undefined ? c : { ...c, ...fitHeader(c.label, c.width) }))

  // shownRows: every row after the column searches, in display order (rows of
  // collapsed groups included). groups: the same rows by group, or null.
  const { shownRows, groups } = useMemo(() => {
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
    const sorted = (list: T[]) => {
      if (!sort || !sortColumn) return list
      const sign = sort.direction === 'asc' ? 1 : -1
      const { sortValue } = sortColumn
      return [...list].sort((a, b) =>
        sign * (sortValue ? sortValue(a) - sortValue(b) : collator.compare(sortColumn.value(a), sortColumn.value(b))),
      )
    }
    if (!groupBy) return { shownRows: sorted(filtered), groups: null }
    // Groups in the order of their first row; a search that leaves a group empty hides it.
    const byKey = new Map<string, T[]>()
    for (const row of filtered) {
      const key = groupBy.key(row)
      const list = byKey.get(key)
      if (list) list.push(row)
      else byKey.set(key, [row])
    }
    const grouped = [...byKey].map(([key, list]) => {
      const groupRows = sorted(list)
      return { key, label: groupBy.label(groupRows), rows: groupRows }
    })
    return { shownRows: grouped.flatMap((g) => g.rows), groups: grouped }
  }, [rows, columns, filters, sort, groupBy])

  const isCollapsed = (key: string) => (groupBy?.defaultCollapsed ?? false) !== toggledGroups.has(key)
  const toggleGroup = (key: string) =>
    setToggledGroups((t) => {
      const next = new Set(t)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  // The rows on screen, for ↑ / ↓ / Home / End: not those of collapsed groups.
  const navRows = groups ? groups.filter((g) => !isCollapsed(g.key)).flatMap((g) => g.rows) : shownRows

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

  const cellsOf = (row: T) => visibleColumns.map((c) => c.value(row))
  const tableData = (data: T[]): TableData => ({
    headers: visibleColumns.map((c) => c.label),
    keys: visibleColumns.map((c) => c.id),
    rows: data.map(cellsOf),
  })
  // Copy All, Excel and Word: every row shown (collapsed groups too), each
  // group under a heading line with its label in the first cell.
  const shownTable = (): TableData => {
    const table = tableData(shownRows)
    if (!groups) return table
    const blanks = visibleColumns.slice(1).map(() => '')
    return { ...table, rows: groups.flatMap((g) => [[g.label, ...blanks], ...g.rows.map(cellsOf)]) }
  }
  // XML has no heading lines: each row gets its group's label as a first element, <group>.
  const xmlTable = (): TableData => {
    const table = tableData(shownRows)
    if (!groups) return table
    return {
      headers: ['Grupa', ...table.headers],
      keys: ['group', ...table.keys],
      rows: groups.flatMap((g) => g.rows.map((row) => [g.label, ...cellsOf(row)])),
    }
  }

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text)
      onMessage('info', done)
    } catch {
      onMessage('error', 'Kopiranje nije uspelo.')
    }
  }

  // A real .xlsx through Go's save dialog; right-aligned columns hold numbers.
  const saveExcel = async () => {
    try {
      const saved = await exportExcel(
        `${exportName}.xlsx`,
        label,
        shownTable(),
        visibleColumns.map((c) => c.align === 'right'),
      )
      if (saved) onMessage('info', `Tabela je sačuvana: ${saved}`)
    } catch (err) {
      onMessage('error', err instanceof Error ? err.message : 'Tabelu nije moguće sačuvati.')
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
    if (e.target !== e.currentTarget || navRows.length === 0) return
    if (e.key === 'Enter' && onActivate && selectedRow) {
      e.preventDefault()
      onActivate(selectedRow)
      return
    }
    if (e.key === ' ' && checkable && selectedKey !== null && selectedRow) {
      e.preventDefault()
      setChecked([selectedKey], !checkedKeys.has(selectedKey))
      return
    }
    // A selected row inside a collapsed group counts as none: ↓ goes to the first row.
    const index = selectedRow ? navRows.indexOf(selectedRow) : -1
    const last = navRows.length - 1
    const target =
      e.key === 'ArrowDown' ? Math.min(index + 1, last)
      : e.key === 'ArrowUp' ? Math.max(index - 1, 0)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? last
      : null
    if (target === null) return
    e.preventDefault()
    onSelect(navRows[target])
  }

  const onContextMenu = (e: MouseEvent<HTMLDivElement>) => {
    e.preventDefault()
    // A right-click inside the open menu (rendered in this grid) leaves it where it is.
    if ((e.target as HTMLElement).closest('.context-menu')) return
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
      onSelect: () => copy(toTsv(shownTable(), true), 'Tabela je kopirana.'),
    },
    { id: 'paste', label: 'Paste', icon: '📋', disabled: true },
    {
      id: 'export-excel',
      label: 'Export table to Excel...',
      icon: '📗',
      separatorBefore: true,
      onSelect: () => void saveExcel(),
    },
    {
      id: 'export-word',
      label: 'Export table to Word...',
      icon: '📘',
      onSelect: () =>
        downloadFile(`${exportName}.doc`, toHtmlDocument(label, shownTable()), 'application/msword'),
    },
    {
      id: 'export-xml',
      label: 'Export table to XML...',
      icon: '🧾',
      onSelect: () =>
        downloadFile(
          `${exportName}.xml`,
          toXml(xmlNames.root, xmlNames.row, xmlTable()),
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
  // The table options button (⧉) sits at the right end of the header row,
  // above the rows' vertical scrollbar, as in the old app. Without a
  // scrollbar its cell is this wide and the last column's rows reach under it.
  const TOOL_WIDTH = 17
  const FILL_MIN_WIDTH = 150
  const toolWidth = scrollbarWidth > 0 ? scrollbarWidth : TOOL_WIDTH
  const fills = visibleColumns.some((c) => c.width === undefined)
  const columnsWidth = visibleColumns.reduce(
    (sum, c) => sum + (c.width ?? FILL_MIN_WIDTH),
    checkable ? CHECK_WIDTH : 0,
  )
  const lastColumn = visibleColumns.at(-1)
  // Rows end at the scrollbar; without one, the last column takes the ⧉ cell's width too.
  const rowExtra = scrollbarWidth > 0 ? 0 : toolWidth
  const colCount = visibleColumns.length + (checkable ? 1 : 0)

  // Header and rows are two tables so the scrollbar starts below the header;
  // the header (and the totals row) follow the rows' sideways scrolling.
  const syncHeader = () => {
    if (!scrollRef.current) return
    if (headRef.current) headRef.current.scrollLeft = scrollRef.current.scrollLeft
    if (footRef.current) footRef.current.scrollLeft = scrollRef.current.scrollLeft
  }

  useLayoutEffect(() => {
    const scroll = scrollRef.current
    const table = bodyTableRef.current
    if (!scroll || !table) return
    const measure = () => setScrollbarWidth(scroll.offsetWidth - scroll.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(scroll)
    observer.observe(table)
    return () => observer.disconnect()
  }, [])

  // The same column widths in both tables; `extraOnLast` widens the last column.
  const cols = (extraOnLast: number) => [
    checkable && <col key="check" style={{ width: CHECK_WIDTH }} />,
    ...visibleColumns.map((c) => {
      const extra = c === lastColumn ? extraOnLast : 0
      return <col key={c.id} style={c.width === undefined ? undefined : { width: c.width + extra }} />
    }),
  ]

  const renderRow = (row: T) => {
    const key = getRowKey(row)
    return (
      <tr
        key={key}
        data-key={key}
        className={key === selectedKey ? 'is-selected' : undefined}
        aria-current={key === selectedKey ? 'true' : undefined}
        onClick={() => onSelect(row)}
        onDoubleClick={onActivate && (() => onActivate(row))}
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
      </tr>
    )
  }

  // A grid with a "fills" column is as wide as the window; otherwise as wide as its columns.
  const tableStyle = (width: number) => (fills ? { width: '100%', minWidth: width } : { width })

  return (
    <div
      className={dark ? 'data-grid data-grid--dark' : detail ? 'data-grid data-grid--detail' : 'data-grid'}
      style={fills ? undefined : { width: `min(100%, ${columnsWidth + toolWidth + 2}px)` }}
      onContextMenu={onContextMenu}
    >
      <div
        ref={headRef}
        className="data-grid__head"
        // Tabbing to a header button off to the side scrolls the header; the rows follow.
        onScroll={() => {
          if (headRef.current && scrollRef.current) scrollRef.current.scrollLeft = headRef.current.scrollLeft
        }}
      >
        <table className="data-grid__table" style={tableStyle(columnsWidth + toolWidth)}>
          <colgroup>
            {cols(0)}
            <col style={{ width: toolWidth }} />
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
                        style={c.headerLines ? ({ '--header-lines': c.headerLines } as CSSProperties) : undefined}
                        title="Sortiraj"
                        onClick={() => toggleSort(c.id)}
                      >
                        {c.label}
                        {/* The ▲ / ▼ may go onto the next line rather than push the label under 🔍. */}
                        {sort?.id === c.id && <wbr />}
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
        </table>
      </div>
      <div
        ref={scrollRef}
        className="data-grid__scroll"
        tabIndex={0}
        role="region"
        aria-label={label}
        onKeyDown={onKeyDown}
        onScroll={syncHeader}
      >
        <table
          ref={bodyTableRef}
          className="data-grid__table"
          style={tableStyle(columnsWidth + rowExtra)}
        >
          <colgroup>{cols(rowExtra)}</colgroup>
          {/* Column names for screen readers; the visible header is the table above. */}
          <thead className="data-grid__sr-head">
            <tr>
              {checkable && (
                <th scope="col">
                  <span className="visually-hidden">Označen</span>
                </th>
              )}
              {visibleColumns.map((c) => (
                <th key={c.id} scope="col">
                  <span className="visually-hidden">{c.label}</span>
                </th>
              ))}
            </tr>
          </thead>
          {groups ? (
            groups.map((g) => {
              const collapsed = isCollapsed(g.key)
              // One tbody per group, so the stripes start again under each heading.
              return (
                <tbody key={g.key}>
                  <tr className="data-grid__group">
                    <td colSpan={colCount}>
                      <button
                        type="button"
                        className="data-grid__group-toggle"
                        aria-expanded={!collapsed}
                        aria-label={`${collapsed ? 'Prikaži' : 'Sakrij'} redove: ${g.label}`}
                        title={collapsed ? 'Prikaži redove' : 'Sakrij redove'}
                        onClick={() => toggleGroup(g.key)}
                      >
                        {collapsed ? '+' : '−'}
                      </button>
                      <span className="data-grid__group-label">{g.label}</span>
                    </td>
                  </tr>
                  {!collapsed && g.rows.map(renderRow)}
                </tbody>
              )
            })
          ) : (
            <tbody>{shownRows.map(renderRow)}</tbody>
          )}
          {shownRows.length === 0 && (
            <tbody>
              <tr>
                <td className="data-grid__empty" colSpan={colCount}>
                  Nema podataka.
                </td>
              </tr>
            </tbody>
          )}
        </table>
      </div>
      {totals && (
        <TotalsRow
          footRef={footRef}
          label={label}
          totals={totals}
          values={totals.values(shownRows)}
          columns={visibleColumns}
          checkable={checkable}
          colgroup={
            <colgroup>
              {cols(0)}
              <col style={{ width: toolWidth }} />
            </colgroup>
          }
          style={tableStyle(columnsWidth + toolWidth)}
        />
      )}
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

interface TotalsRowProps<T> {
  footRef: RefObject<HTMLDivElement | null>
  label: string
  totals: GridTotals<T>
  values: Partial<Record<string, ReactNode>>
  columns: GridColumn<T>[]
  checkable: boolean
  /** The same column widths as the header table. */
  colgroup: ReactNode
  style: CSSProperties
}

/** The fixed `UKUPNO` row under the rows, laid out like the header table. */
function TotalsRow<T>({ footRef, label, totals, values, columns, checkable, colgroup, style }: TotalsRowProps<T>) {
  // The label spans the cells before the first column with a value.
  const firstValue = columns.findIndex((c) => values[c.id] !== undefined)
  // When the first column shown has a value (others hidden with ⧉), the label
  // only names the row for screen readers, so no total is hidden under it.
  const labelColumns = firstValue < 0 ? columns.length : firstValue
  const labelSpan = labelColumns + (checkable ? 1 : 0)
  const rest = columns.slice(labelColumns)
  return (
    <div ref={footRef} className="data-grid__foot">
      <table className="data-grid__table data-grid__totals" style={style} aria-label={`${label}: ${totals.label}`}>
        {colgroup}
        <tbody>
          <tr>
            {labelSpan > 0 ? (
              <th scope="row" colSpan={labelSpan}>
                {totals.label}
              </th>
            ) : null}
            {rest.map((c) => (
              <td key={c.id} className={c.align && `data-grid__cell--${c.align}`}>
                {values[c.id]}
              </td>
            ))}
            <td className="data-grid__tool-cell" />
          </tr>
        </tbody>
      </table>
    </div>
  )
}
