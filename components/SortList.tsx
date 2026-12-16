'use client'
import { useEffect, useRef, useState, type PointerEvent as Press, type ReactNode } from 'react'
import { toast } from './feedback'
import { Icon } from './Icon'

export function move<T>(items: T[], from: number, to: number) {
  const next = [...items]
  next.splice(to, 0, next.splice(from, 1)[0])
  return next
}

export function useRemove<T>(items: T[], onChange: (items: T[]) => void) {
  const now = useRef({ items, onChange })
  now.current = { items, onChange }
  return (index: number, message: string) => {
    const gone = items[index]
    onChange(items.filter((_, n) => n !== index))
    const undo = () => now.current.onChange([...now.current.items.slice(0, index), gone, ...now.current.items.slice(index)])
    toast(message, { label: 'Undo', run: undo })
  }
}

export function SortList<T>({ items, onMove, keyOf, nameOf, disabled, className = '', children }: {
  items: T[]
  onMove: (from: number, to: number) => void
  keyOf: (item: T, index: number) => string | number
  nameOf: (item: T, index: number) => string
  disabled?: boolean
  className?: string
  children: (item: T, index: number, controls: ReactNode) => ReactNode
}) {
  const list = useRef<HTMLOListElement>(null)
  const focusNext = useRef<{ index: number; dir: string } | null>(null)
  const [drag, setDrag] = useState<{ from: number; gap: number } | null>(null)
  const [said, setSaid] = useState('')

  function go(from: number, to: number) {
    onMove(from, to)
    setSaid(`${nameOf(items[from], from)} moved to place ${to + 1} of ${items.length}`)
  }

  // Moving a row in the page drops keyboard focus, so put it back on the same arrow.
  useEffect(() => {
    const wanted = focusNext.current
    if (!wanted) return
    focusNext.current = null
    const row = list.current?.children[wanted.index]
    const arrow = (dir: string) => row?.querySelector<HTMLButtonElement>(`[data-dir="${dir}"]:not(:disabled)`)
    ;(arrow(wanted.dir) ?? arrow(wanted.dir === 'up' ? 'down' : 'up'))?.focus()
  }, [items])

  function startDrag(e: Press, from: number) {
    if (disabled || e.button !== 0) return
    e.preventDefault()
    let y = e.clientY
    let gap = from
    setDrag({ from, gap })
    const scroller = setInterval(() => {
      if (y < 110) window.scrollBy(0, -14)
      else if (y > window.innerHeight - 110) window.scrollBy(0, 14)
    }, 16)
    const moving = (p: PointerEvent) => {
      y = p.clientY
      const rows = [...list.current!.children]
      gap = rows.filter((r) => { const b = r.getBoundingClientRect(); return y > b.top + b.height / 2 }).length
      setDrag({ from, gap })
    }
    const stop = (p: PointerEvent) => {
      clearInterval(scroller)
      window.removeEventListener('pointermove', moving)
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
      setDrag(null)
      const to = gap > from ? gap - 1 : gap
      if (p.type === 'pointerup' && to !== from) go(from, to)
    }
    window.addEventListener('pointermove', moving)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
  }

  return (
    <>
      <ol ref={list} className={`sort ${className}`}>
        {items.map((item, i) => {
          const arrow = (dir: 'up' | 'down', to: number) => (
            <button type="button" className="btn icon" data-dir={dir} disabled={disabled || to < 0 || to >= items.length}
              aria-label={`Move ${nameOf(item, i)} ${dir}`}
              onClick={() => { focusNext.current = { index: to, dir }; go(i, to) }}>
              <Icon name={dir} />
            </button>
          )
          const controls = (
            <div className="mover">
              <span className="handle" title="Drag to move" aria-hidden="true" data-off={disabled || undefined} onPointerDown={(e) => startDrag(e, i)}><Icon name="drag" /></span>
              {arrow('up', i - 1)}
              {arrow('down', i + 1)}
            </div>
          )
          const mark = !drag || drag.gap === drag.from || drag.gap === drag.from + 1 ? ''
            : drag.gap === i ? ' drop-above' : drag.gap === items.length && i === items.length - 1 ? ' drop-below' : ''
          return <li key={keyOf(item, i)} className={(drag?.from === i ? 'dragging' : '') + mark}>{children(item, i, controls)}</li>
        })}
      </ol>
      <span className="sr" aria-live="polite">{said}</span>
    </>
  )
}
