'use client'
import { useEffect, useRef, useState } from 'react'
import { STORE } from '@/lib/api'
import { Icon } from './Icon'

const widths = { phone: 390, desktop: 1280 }

export function Preview({ path, live, version, dirty, onRefresh }: { path: string; live: boolean; version: number; dirty: boolean; onRefresh: () => void }) {
  const [size, setSize] = useState<keyof typeof widths>('phone')
  const [room, setRoom] = useState({ width: 0, height: 0 })
  const stage = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!stage.current) return
    const watch = new ResizeObserver(([e]) => setRoom(e.contentRect))
    watch.observe(stage.current)
    return () => watch.disconnect()
  }, [])

  const scale = Math.min(1, room.width / widths[size])
  return (
    <aside className="preview" aria-label="Preview of the page">
      <div className="preview-head">
        <p><b>Preview</b><small>{dirty ? 'Press Save to see your changes here' : 'This is the saved page'}</small></p>
        <button type="button" className="btn icon" aria-label="Phone size" aria-pressed={size === 'phone'} onClick={() => setSize('phone')}><Icon name="phone" /></button>
        <button type="button" className="btn icon" aria-label="Computer size" aria-pressed={size === 'desktop'} onClick={() => setSize('desktop')}><Icon name="desktop" /></button>
        <button type="button" className="btn icon" aria-label="Load the preview again" onClick={onRefresh}><Icon name="refresh" /></button>
      </div>
      <div className="stage" ref={stage}>
        {!live ? <p className="empty">This page is a draft. Switch it on under Google and settings, then save, to see it here.</p> : room.width > 0 && (
          <div style={{ width: widths[size] * scale, height: room.height }}>
            <iframe key={version} title="Store preview" src={STORE + path} style={{ width: widths[size], height: room.height / scale, transform: `scale(${scale})` }} />
          </div>
        )}
      </div>
    </aside>
  )
}
