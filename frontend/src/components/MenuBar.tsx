import { useEffect, useRef, useState } from 'react'
import type { Menu, MenuItem } from '../types/menu'
import './MenuBar.css'

interface MenuBarProps {
  menus: Menu[]
  onSelect?: (menu: Menu, item: MenuItem) => void
}

/**
 * Desktop-style top menu bar (disclosure pattern: plain buttons with
 * aria-expanded, Tab moves through items). Click a menu to open its dropdown;
 * while one is open, hovering another menu switches to it. Items with a
 * submenu (▸) open it on hover or click. Escape closes everything and returns
 * focus to the menu's button; a click outside closes it.
 * Menus without items are shown but do not open.
 */
export function MenuBar({ menus, onSelect }: MenuBarProps) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [openSubId, setOpenSubId] = useState<string | null>(null)
  const barRef = useRef<HTMLElement>(null)
  const triggerRefs = useRef(new Map<string, HTMLButtonElement>())

  const openMenu = (id: string | null) => {
    setOpenId(id)
    setOpenSubId(null)
  }

  const select = (menu: Menu, item: MenuItem) => {
    triggerRefs.current.get(menu.id)?.focus()
    openMenu(null)
    onSelect?.(menu, item)
  }

  useEffect(() => {
    if (openId === null) return

    const onPointerDown = (e: PointerEvent) => {
      if (!barRef.current?.contains(e.target as Node)) {
        setOpenId(null)
        setOpenSubId(null)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      triggerRefs.current.get(openId)?.focus()
      setOpenId(null)
      setOpenSubId(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [openId])

  return (
    <nav className="menu-bar" ref={barRef} aria-label="Glavni meni">
      <ul className="menu-bar__list">
        {menus.map((menu) => {
          const hasItems = menu.items.length > 0
          const isOpen = openId === menu.id
          const dropdownId = `menu-bar-${menu.id}`
          return (
            <li key={menu.id} className="menu-bar__entry">
              <button
                type="button"
                ref={(el) => {
                  if (el) triggerRefs.current.set(menu.id, el)
                  else triggerRefs.current.delete(menu.id)
                }}
                className={`menu-bar__trigger${isOpen ? ' is-open' : ''}`}
                aria-expanded={hasItems ? isOpen : undefined}
                aria-controls={hasItems ? dropdownId : undefined}
                onClick={() => {
                  if (hasItems) openMenu(isOpen ? null : menu.id)
                }}
                onMouseEnter={() => {
                  if (openId !== null && openId !== menu.id) openMenu(hasItems ? menu.id : null)
                }}
              >
                {menu.label}
              </button>
              {isOpen && (
                <ul className="menu-bar__dropdown" id={dropdownId}>
                  {menu.items.map((item) => {
                    if (!item.items) {
                      return (
                        <li key={item.id} onMouseEnter={() => setOpenSubId(null)}>
                          <button
                            type="button"
                            className="menu-bar__item"
                            onClick={() => select(menu, item)}
                          >
                            {item.label}
                          </button>
                        </li>
                      )
                    }

                    const subOpen = openSubId === item.id && item.items.length > 0
                    const subId = `${dropdownId}-${item.id}`
                    return (
                      <li
                        key={item.id}
                        className="menu-bar__sub-entry"
                        onMouseEnter={() => setOpenSubId(item.id)}
                      >
                        <button
                          type="button"
                          className={`menu-bar__item menu-bar__item--parent${subOpen ? ' is-open' : ''}`}
                          aria-expanded={item.items.length > 0 ? subOpen : undefined}
                          aria-controls={item.items.length > 0 ? subId : undefined}
                          // Always open (never toggle): hovering already opened it, so a toggle would close it on click.
                          onClick={() => setOpenSubId(item.id)}
                        >
                          {item.label}
                          <span className="menu-bar__arrow" aria-hidden="true">
                            ▸
                          </span>
                        </button>
                        {subOpen && (
                          <ul className="menu-bar__dropdown menu-bar__dropdown--sub" id={subId}>
                            {item.items.map((sub) => (
                              <li key={sub.id}>
                                <button
                                  type="button"
                                  className="menu-bar__item"
                                  onClick={() => select(menu, sub)}
                                >
                                  {sub.label}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
