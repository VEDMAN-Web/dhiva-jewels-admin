'use client'
import Link from 'next/link'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export function Top({ title, tab = title, back, isNew, dirty, busy, onSave, saveLabel = 'Save', children }: {
  title: string; tab?: string; back?: { href: string; label: string }; isNew?: boolean; dirty?: boolean; busy?: boolean
  onSave?: () => void; saveLabel?: string; children?: ReactNode
}) {
  useEffect(() => { document.title = `${tab} | Dhiva Admin` }, [tab])
  return (
    <header className="top">
      {back && <Link href={back.href} className="btn icon" aria-label={back.label}><Icon name="back" /></Link>}
      <h1>{title}</h1>
      {onSave && (dirty || busy || !isNew) && (
        <span className={busy ? 'state' : dirty ? 'state dirty' : 'state saved'} role="status">
          {busy ? 'Saving' : dirty ? <span>Not saved<span className="on-desk"> yet</span></span> : <><Icon name="check" size={16} />Saved</>}
        </span>
      )}
      {children}
      {onSave && <button type="button" className="btn gold" disabled={busy || !dirty} onClick={onSave}>{saveLabel}</button>}
    </header>
  )
}

export function Help({ children, about }: { children: ReactNode; about: string }) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const place = () => {
    const at = button.current!.getBoundingClientRect()
    const el = box.current!
    const { width, height } = el.getBoundingClientRect()
    const zoom = Number(getComputedStyle(document.documentElement).zoom) || 1 // measured sizes include it, "left" and "top" do not
    el.style.left = `${Math.max(12, Math.min(at.left - 20, window.innerWidth - width - 12)) / zoom}px`
    el.style.top = `${(at.bottom + height + 12 > window.innerHeight ? Math.max(12, at.top - height - 6) : at.bottom + 6) / zoom}px`
  }
  return (
    <>
      <button ref={button} type="button" className="help" popoverTarget={id} aria-label={`Help: ${about}`}>i</button>
      <div ref={box} id={id} popover="auto" className="bubble" onToggle={(e) => (e.nativeEvent as ToggleEvent).newState === 'open' && place()}>{children}</div>
    </>
  )
}

type Base = { label: string; help?: ReactNode; hint?: ReactNode; error?: string; required?: boolean }

export function Box({ label, help, hint, error, required, count, children }: Base & { count?: ReactNode; children: (id: string, described?: string) => ReactNode }) {
  const id = useId()
  return (
    <div className={error ? 'field wrong' : 'field'}>
      <div className="label">
        <label htmlFor={id}>{label}{required && <em> (needed)</em>}</label>
        {help && <Help about={label}>{help}</Help>}
        {count}
      </div>
      {children(id, error || hint ? `${id}-hint` : undefined)}
      {(error || hint) && <p id={`${id}-hint`} className={error ? 'hint error' : 'hint'}>{error || hint}</p>}
    </div>
  )
}

export function Text({ value, onChange, rows, max, ideal, type = 'text', placeholder, autoComplete, list, ...base }: Base & {
  value?: string; onChange: (v: string) => void; rows?: number; max?: number; ideal?: number
  type?: string; placeholder?: string; autoComplete?: string; list?: string
}) {
  const length = (value ?? '').length
  const limit = ideal ?? (max && length > max * 0.7 ? max : undefined)
  const count = limit ? <span className={length > limit ? 'count over' : 'count'}>{length} of {limit}</span> : undefined
  return (
    <Box {...base} count={count}>
      {(id, described) => {
        const props = {
          id, 'aria-describedby': described, 'aria-invalid': !!base.error, value: value ?? '', maxLength: ideal ? undefined : max, placeholder, autoComplete,
          onChange: (e: { target: { value: string } }) => onChange(e.target.value),
        }
        return rows ? <textarea rows={rows} {...props} /> : <input type={type} list={list} {...props} />
      }}
    </Box>
  )
}

export function Num({ value, onChange, unit, ...base }: Base & { value?: number; onChange: (v: number | undefined) => void; unit?: string }) {
  return (
    <Box {...base}>
      {(id, described) => (
        <div className="unit">
          {unit && <span>{unit}</span>}
          <input id={id} aria-describedby={described} aria-invalid={!!base.error} type="number" inputMode="numeric" min={0} value={value ?? ''}
            onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))} />
        </div>
      )}
    </Box>
  )
}

export function Select({ value, onChange, options, ...base }: Base & { value?: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <Box {...base}>
      {(id, described) => (
        <select id={id} aria-describedby={described} aria-invalid={!!base.error} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
    </Box>
  )
}

export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className="switch" onClick={() => onChange(!on)}><i /></button>
}

export function Toggle({ label, on, onChange, help, hint }: { label: string; on: boolean; onChange: (on: boolean) => void; help?: ReactNode; hint?: ReactNode }) {
  return (
    <div className="toggle">
      <div>
        <div className="label"><b>{label}</b>{help && <Help about={label}>{help}</Help>}</div>
        {hint && <p className="hint">{hint}</p>}
      </div>
      <Switch on={on} onChange={onChange} label={label} />
    </div>
  )
}

export function Panel({ title, help, children, aside }: { title?: string; help?: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="panel">
      {title && <div className="panel-head"><h2>{title}</h2>{help && <Help about={title}>{help}</Help>}{aside}</div>}
      {children}
    </section>
  )
}

export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {tabs.map((t) => <button key={t.value} type="button" aria-pressed={t.value === value} onClick={() => onChange(t.value)}>{t.label}</button>)}
    </div>
  )
}

export function Search({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return <div className="search"><Icon name="search" /><input type="search" aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} /></div>
}

export const Problem = ({ text }: { text?: string | null }) => text ? <div className="problem" role="alert"><Icon name="warn" /><span>{text}</span></div> : null

export function Waiting({ error }: { error?: string | null }) {
  return error
    ? <div className="empty"><Icon name="warn" size={28} /><p>{error}</p><button type="button" className="btn" onClick={() => window.location.reload()}>Try again</button></div>
    : <div className="empty" role="status"><p>Loading</p></div>
}

export function Empty({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  return <div className="empty"><Icon name={icon} size={28} /><h2>{title}</h2>{children}</div>
}

export const Live = ({ status }: { status: 'live' | 'draft' }) => <span className={`pill ${status}`}>{status === 'live' ? 'On the store' : 'Draft'}</span>
