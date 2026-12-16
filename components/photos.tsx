'use client'
import { useEffect, useRef, useState } from 'react'
import { api, photoUrl } from '@/lib/api'
import type { Img, List, Media } from '@/lib/types'
import { uploadPhoto } from '@/lib/upload'
import { Modal, toast } from './feedback'
import { Icon } from './Icon'
import { move, SortList, useRemove } from './SortList'
import { Problem, Search, Text } from './ui'

export function Thumb({ img, size = 'md' }: { img?: Img | null; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`thumb ${size}`}>
      {img?.id ? <img src={photoUrl(img, size === 'lg' ? 640 : 160)} alt={img.alt} style={{ objectPosition: img.pos }} loading="lazy" /> : <Icon name="photos" />}
    </span>
  )
}

type Waiting = { key: number; file: File; url: string; alt: string; percent: number; error?: string }
let nextKey = 0

export function Uploader({ onDone }: { onDone: (media: Media) => void }) {
  const [queue, setQueue] = useState<Waiting[]>([])
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const change = (key: number, patch: Partial<Waiting>) => setQueue((q) => q.map((w) => (w.key === key ? { ...w, ...patch } : w)))
  const add = (files: FileList | null) =>
    setQueue((q) => [...q, ...[...(files ?? [])].filter((f) => f.type.startsWith('image/')).map((file) => ({ key: nextKey++, file, url: URL.createObjectURL(file), alt: '', percent: 0 }))])

  async function send() {
    setTried(true)
    if (queue.some((w) => w.alt.trim().length < 3)) return
    setBusy(true)
    let sent = 0
    for (const w of queue) {
      try {
        const media = await uploadPhoto(w.file, w.alt.trim(), (percent) => change(w.key, { percent, error: undefined }))
        URL.revokeObjectURL(w.url)
        setQueue((q) => q.filter((x) => x.key !== w.key))
        sent++
        onDone(media)
      } catch (e) {
        change(w.key, { percent: 0, error: (e as Error).message })
      }
    }
    setBusy(false)
    setTried(false)
    if (sent) toast(sent === 1 ? 'Photo uploaded' : `${sent} photos uploaded`)
  }

  return (
    <div className="uploader" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files) }}>
      <div className="drop">
        <p><b>Add new photos</b><span>Drop them here, or choose from your phone or computer.</span></p>
        <button type="button" className="btn wine" disabled={busy} onClick={() => input.current!.click()}><Icon name="plus" />Choose photos</button>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden aria-label="Choose photos" onChange={(e) => { add(e.target.files); e.target.value = '' }} />
      </div>
      {queue.length > 0 && (
        <>
          <ul className="queue">
            {queue.map((w) => (
              <li key={w.key}>
                <span className="thumb md"><img src={w.url} alt="" /></span>
                <div className="grow">
                  <Text label={`What does this photo show?`} value={w.alt} max={200} placeholder="For example: gold hoop earrings worn with a red saree" onChange={(alt) => change(w.key, { alt })}
                    error={w.error ?? (tried && w.alt.trim().length < 3 ? 'Write a few words first. Google and blind shoppers read this.' : undefined)} />
                  {busy && <progress max={100} value={w.percent} aria-label={`Upload of ${w.file.name}`} />}
                </div>
                <button type="button" className="btn icon" aria-label={`Remove ${w.file.name}`} disabled={busy} onClick={() => setQueue((q) => q.filter((x) => x.key !== w.key))}><Icon name="close" /></button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn wine" disabled={busy} onClick={send}>{busy ? 'Uploading' : queue.length === 1 ? 'Upload this photo' : `Upload ${queue.length} photos`}</button>
        </>
      )}
    </div>
  )
}

export function useLibrary(q: string) {
  const [items, setItems] = useState<Media[]>([])
  const [total, setTotal] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const page = useRef(1)

  async function load(next: number) {
    try {
      const part = await api<List<Media>>(`/media?limit=48&page=${next}&q=${encodeURIComponent(q)}`)
      page.current = next
      setItems((old) => (next === 1 ? part.items : [...old, ...part.items.filter((m) => !old.some((o) => o.id === m.id))]))
      setTotal(part.total)
    } catch (e) {
      setError((e as Error).message)
    }
  }
  useEffect(() => {
    const timer = setTimeout(() => load(1), q ? 300 : 0)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])
  return { items, setItems, total, setTotal, error, more: () => load(page.current + 1) }
}

export function PhotoPicker({ many, onPick, onClose }: { many?: boolean; onPick: (imgs: Img[]) => void; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState<Img[]>([])
  const library = useLibrary(q)
  const toggle = (m: Media) => {
    const img = { id: m.id, alt: m.alt }
    if (!many) return onPick([img])
    setPicked((p) => (p.some((x) => x.id === m.id) ? p.filter((x) => x.id !== m.id) : [...p, img]))
  }
  return (
    <Modal wide title={many ? 'Choose photos' : 'Choose a photo'} onClose={onClose}
      foot={many && <button type="button" className="btn wine" disabled={!picked.length} onClick={() => onPick(picked)}>{picked.length ? `Add ${picked.length}` : 'Add'}</button>}>
      <Uploader onDone={(m) => { library.setItems((old) => [m, ...old]); toggle(m) }} />
      <Search label="Search your photos" value={q} onChange={setQ} />
      <Problem text={library.error} />
      <div className="photo-grid">
        {library.items.map((m) => {
          const at = picked.findIndex((p) => p.id === m.id)
          return (
            <button key={m.id} type="button" className="photo" aria-pressed={at >= 0} aria-label={m.alt} onClick={() => toggle(m)}>
              <img src={photoUrl(m, 320)} alt="" loading="lazy" />
              {at >= 0 && <i>{at + 1}</i>}
            </button>
          )
        })}
      </div>
      {library.total === 0 && <p className="hint">No photos found. Add one above.</p>}
      {library.total !== null && library.items.length < library.total && <button type="button" className="btn center" onClick={library.more}>Show more photos</button>}
    </Modal>
  )
}

function PhotoDetails({ img, onChange, error }: { img: Img; onChange: (img: Img) => void; error?: string }) {
  const [x, y] = (img.pos ?? '50% 50%').split(' ').map(parseFloat)
  const focus = (nx: number, ny: number) => onChange({ ...img, pos: `${Math.round(nx)}% ${Math.round(ny)}%` })
  return (
    <div className="photo-details">
      <Text label="What the photo shows" value={img.alt} max={200} error={error} onChange={(alt) => onChange({ ...img, alt })}
        help="One plain line that says what is in the photo. Google reads it, and so do phones that read pages aloud for blind shoppers. Example: gold hoop earrings worn with a red saree." />
      <details>
        <summary>Choose the part that must stay visible</summary>
        <p className="hint">On small screens the photo is cut to fit. Tap the most important spot, for example the jewellery or the face.</p>
        <div className="focus">
          <div className="focus-photo" onClick={(e) => {
            const b = e.currentTarget.getBoundingClientRect()
            focus(((e.clientX - b.left) / b.width) * 100, ((e.clientY - b.top) / b.height) * 100)
          }}>
            <img src={photoUrl(img, 320)} alt="" /><i style={{ left: `${x}%`, top: `${y}%` }} />
          </div>
          <div className="grow">
            <label>Left to right<input type="range" min={0} max={100} value={x} onChange={(e) => focus(Number(e.target.value), y)} /></label>
            <label>Top to bottom<input type="range" min={0} max={100} value={y} onChange={(e) => focus(x, Number(e.target.value))} /></label>
          </div>
        </div>
      </details>
    </div>
  )
}

export function PhotoField({ label, required, value, onChange, error, altError, hint }: { label: string; required?: boolean; value?: Img | null; onChange: (img: Img | null) => void; error?: string; altError?: string; hint?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={error ? 'field wrong' : 'field'} role="group" aria-label={label}>
      <div className="label"><b>{label}{required && <em> (needed)</em>}</b></div>
      <div className="photo-row">
        <Thumb img={value} size="lg" />
        <div className="grow">
          <div className="row">
            <button type="button" className="btn" onClick={() => setOpen(true)}>{value?.id ? 'Change photo' : 'Choose photo'}</button>
            {value?.id && <button type="button" className="btn" onClick={() => onChange(null)}>Remove</button>}
          </div>
          {value?.id && <PhotoDetails img={value} onChange={onChange} error={altError} />}
        </div>
      </div>
      {(error || hint) && <p className={error ? 'hint error' : 'hint'}>{error || hint}</p>}
      {open && <PhotoPicker onClose={() => setOpen(false)} onPick={([img]) => { onChange(img); setOpen(false) }} />}
    </div>
  )
}

export function PhotoList({ value, onChange, errors, max }: { value: Img[]; onChange: (imgs: Img[]) => void; errors: Record<string, string>; max: number }) {
  const [open, setOpen] = useState(false)
  const remove = useRemove(value, onChange)
  const add = (imgs: Img[]) => {
    onChange([...value, ...imgs.filter((i) => !value.some((v) => v.id === i.id))].slice(0, max))
    setOpen(false)
  }
  return (
    <div className="stack">
      <Problem text={errors.images} />
      {value.length > 0 && (
        <SortList items={value} keyOf={(i) => i.id} nameOf={(_, i) => `Photo ${i + 1}`} onMove={(from, to) => onChange(move(value, from, to))}>
          {(img, i, controls) => (
            <div className="card photo-item">
              <Thumb img={img} size="lg" />
              <div className="photo-body"><PhotoDetails img={img} error={errors[`images.${i}.alt`]} onChange={(next) => onChange(value.map((v, n) => (n === i ? next : v)))} /></div>
              <div className="tools">
                {i === 0 ? <span className="pill live">Main photo</span> : <b>Photo {i + 1}</b>}
                <span className="push">{controls}</span>
                <button type="button" className="btn icon" aria-label={`Remove photo ${i + 1}`} onClick={() => remove(i, 'Photo removed')}><Icon name="bin" /></button>
              </div>
            </div>
          )}
        </SortList>
      )}
      <button type="button" className="btn" disabled={value.length >= max} onClick={() => setOpen(true)}><Icon name="plus" />Add photos</button>
      {open && <PhotoPicker many onClose={() => setOpen(false)} onPick={add} />}
    </div>
  )
}

