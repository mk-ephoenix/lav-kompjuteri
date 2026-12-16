import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import './ContextMenu.css'

export interface ContextMenuItem {
  id: string
  label: string
  icon?: ReactNode
  disabled?: boolean
  /** Makes the item a toggle with a check mark; toggles keep the menu open. */
  checked?: boolean
  /** Draws a separator line above the item. */
  separatorBefore?: boolean
  /** Present when the item opens a submenu (shown with ▸). */
  items?: ContextMenuItem[]
  onSelect?: () => void
}

interface ContextMenuProps {
  /** Viewport coordinates of the pointer (or the element) that opened the menu. */
  x: number
  y: number
  label: string
  items: ContextMenuItem[]
  onClose: () => void
}

/**
 * Right-click menu at a viewport position, kept inside the window.
 * Arrow keys move between items, → / ← open and close a submenu, Escape
 * closes and returns focus to where it was. A click or scroll outside closes it.
 */
export function ContextMenu({ x, y, label, items, onClose }: ContextMenuProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const focusSubRef = useRef(false)
  const [openSubId, setOpenSubId] = useState<string | null>(null)

  // Place inside the viewport; flip submenus to the left near the right edge.
  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    const { width, height } = el.getBoundingClientRect()
    el.style.left = `${Math.max(0, Math.min(x, window.innerWidth - width - 2))}px`
    el.style.top = `${Math.max(0, Math.min(y, window.innerHeight - height - 2))}px`
    el.classList.toggle('context-menu--flip', x + width * 2 > window.innerWidth)
  }, [x, y])

  // Lift an open submenu that would run past the bottom of the window.
  useLayoutEffect(() => {
    const sub = rootRef.current?.querySelector<HTMLElement>('.context-menu__list--sub')
    if (!sub) return
    sub.style.top = ''
    const overflow = sub.getBoundingClientRect().bottom - (window.innerHeight - 2)
    if (overflow > 0) sub.style.top = `${sub.offsetTop - overflow}px`
  }, [openSubId])

  useEffect(() => {
    returnFocusRef.current = document.activeElement as HTMLElement | null
    rootRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
  }, [])

  useEffect(() => {
    const isOutside = (e: Event) => !rootRef.current?.contains(e.target as Node)
    const onPointerDown = (e: PointerEvent) => isOutside(e) && onClose()
    const onScroll = (e: Event) => isOutside(e) && onClose()
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      returnFocusRef.current?.focus()
      onClose()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('scroll', onScroll, true)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onClose)
    window.addEventListener('blur', onClose)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('scroll', onScroll, true)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onClose)
      window.removeEventListener('blur', onClose)
    }
  }, [onClose])

  // After → opened a submenu, move focus into it.
  useEffect(() => {
    if (!focusSubRef.current || openSubId === null) return
    focusSubRef.current = false
    rootRef.current
      ?.querySelector<HTMLButtonElement>('.context-menu__list--sub button:not(:disabled)')
      ?.focus()
  }, [openSubId])

  const activate = (item: ContextMenuItem) => {
    item.onSelect?.()
    if (item.checked !== undefined) return
    returnFocusRef.current?.focus()
    onClose()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Tab') {
      // Like desktop menus: Tab leaves the menu and closes it.
      onClose()
      return
    }
    const target = e.target as HTMLElement
    const list = target.closest('ul')
    if (!list) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const buttons = Array.from(
        list.querySelectorAll<HTMLButtonElement>(':scope > li > button:not(:disabled)'),
      )
      const step = e.key === 'ArrowDown' ? 1 : -1
      const next = (buttons.indexOf(target as HTMLButtonElement) + step + buttons.length) % buttons.length
      buttons[next]?.focus()
    } else if (e.key === 'ArrowRight' && target.dataset.submenu) {
      e.preventDefault()
      focusSubRef.current = true
      setOpenSubId(target.dataset.submenu)
    } else if (e.key === 'ArrowLeft' && list.classList.contains('context-menu__list--sub')) {
      e.preventDefault()
      list.parentElement?.querySelector<HTMLButtonElement>(':scope > button')?.focus()
      setOpenSubId(null)
    }
  }

  const renderList = (list: ContextMenuItem[], isSub: boolean) => (
    <ul className={`context-menu__list${isSub ? ' context-menu__list--sub' : ''}`}>
      {list.map((item) => {
        const subOpen = item.items !== undefined && openSubId === item.id
        return (
          <li
            key={item.id}
            className={`context-menu__entry${item.separatorBefore ? ' context-menu__entry--separated' : ''}`}
            onMouseEnter={(e) => {
              // If the keyboard is in the menu, follow the mouse so focus never
              // sits on a submenu item that is about to close.
              if (rootRef.current?.contains(document.activeElement)) {
                e.currentTarget.querySelector<HTMLButtonElement>(':scope > button:not(:disabled)')?.focus()
              }
              if (!isSub) setOpenSubId(item.items && !item.disabled ? item.id : null)
            }}
          >
            <button
              type="button"
              className={`context-menu__item${subOpen ? ' is-open' : ''}`}
              disabled={item.disabled}
              aria-expanded={item.items ? subOpen : undefined}
              aria-pressed={item.checked}
              data-submenu={item.items ? item.id : undefined}
              onClick={(e) => {
                if (!item.items) return activate(item)
                // Opened with Enter/Space (no pointer): move focus into the submenu.
                focusSubRef.current = e.detail === 0
                setOpenSubId(item.id)
              }}
            >
              <span className="context-menu__icon" aria-hidden="true">
                {item.checked === undefined ? item.icon : item.checked ? '✓' : ''}
              </span>
              <span className="context-menu__label">{item.label}</span>
              {item.items && (
                <span className="context-menu__arrow" aria-hidden="true">
                  ▸
                </span>
              )}
            </button>
            {subOpen && item.items && renderList(item.items, true)}
          </li>
        )
      })}
    </ul>
  )

  return (
    <div
      ref={rootRef}
      className="context-menu"
      role="group"
      aria-label={label}
      style={{ left: x, top: y }}
      onKeyDown={onKeyDown}
      onContextMenu={(e) => e.preventDefault()}
    >
      {renderList(items, false)}
    </div>
  )
}
