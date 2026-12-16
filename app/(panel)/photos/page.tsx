'use client'
import { useState } from 'react'
import { ask, Modal, toast, toastError } from '@/components/feedback'
import { Icon } from '@/components/Icon'
import { Uploader, useLibrary } from '@/components/photos'
import { Empty, Panel, Problem, Search, Text, Top } from '@/components/ui'
import { api, ApiError, photoUrl } from '@/lib/api'
import { day } from '@/lib/format'
import type { Media } from '@/lib/types'

export default function Photos() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Media | null>(null)
  const library = useLibrary(q)
  return (
    <>
      <Top title="Photos" />
      <Panel><Uploader onDone={(m) => { library.setItems((all) => [m, ...all]); library.setTotal((t) => (t ?? 0) + 1) }} /></Panel>
      <div className="filters"><Search label="Search by what the photo shows" value={q} onChange={setQ} /></div>
      <Problem text={library.error} />
      {library.total === 0 && <Empty icon="photos" title={q ? 'No photo matches' : 'No photos yet'}><p>{q ? 'Try another word.' : 'Add your first photos above.'}</p></Empty>}
      {library.total ? <p className="count-line">{library.total} photos. Tap one to change its description or delete it.</p> : null}
      <div className="photo-grid">
        {library.items.map((m) => <button key={m.id} type="button" className="photo" aria-label={m.alt || 'Photo without a description'} onClick={() => setOpen(m)}><img src={photoUrl(m, 320)} alt="" loading="lazy" /></button>)}
      </div>
      {library.total !== null && library.items.length < library.total && <button type="button" className="btn center" onClick={library.more}>Show more photos</button>}
      {open && (
        <PhotoDialog media={open} onClose={() => setOpen(null)}
          onSaved={(m) => { library.setItems((all) => all.map((x) => (x.id === m.id ? m : x))); setOpen(null) }}
          onDeleted={() => { library.setItems((all) => all.filter((x) => x.id !== open.id)); library.setTotal((t) => t! - 1); setOpen(null) }} />
      )}
    </>
  )
}

function PhotoDialog({ media, onClose, onSaved, onDeleted }: { media: Media; onClose: () => void; onSaved: (m: Media) => void; onDeleted: () => void }) {
  const [alt, setAlt] = useState(media.alt)
  const [error, setError] = useState('')
  const [usedIn, setUsedIn] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    try {
      onSaved(await api<Media>(`/media/${media.id}`, 'PUT', { alt }))
      toast('Saved')
    } catch (e) {
      setError((e as ApiError).fields.alt || (e as Error).message)
      setBusy(false)
    }
  }
  async function remove() {
    if (!(await ask({ title: 'Delete this photo?', text: 'It is removed for good. If it is still used somewhere, we will tell you where first.', yes: 'Delete for good', danger: true }))) return
    try {
      await api(`/media/${media.id}`, 'DELETE')
      toast('Photo deleted')
      onDeleted()
    } catch (e) {
      const places = (e as ApiError).usedIn as string[]
      if (places.length) setUsedIn(places)
      else toastError(e)
    }
  }
  return (
    <Modal title="Photo" onClose={onClose} foot={<button type="button" className="btn gold" disabled={busy || alt === media.alt} onClick={save}>Save</button>}>
      <div className="photo-view">
        <img src={photoUrl(media, 640)} alt={media.alt} />
        <div className="stack">
          <Text label="What the photo shows" required value={alt} max={200} rows={3} error={error} onChange={setAlt} help="One plain line. New places where you use this photo start with these words." />
          <p className="hint">{media.width} x {media.height}, added {day(media.createdAt)}</p>
          {usedIn.length > 0 && <div className="problem" role="alert"><Icon name="warn" /><div><b>Not deleted, this photo is still used here:</b><ul>{usedIn.map((u) => <li key={u}>{u}</li>)}</ul>Choose another photo there first, then delete this one.</div></div>}
          <button type="button" className="btn badline" onClick={remove}><Icon name="bin" />Delete photo</button>
        </div>
      </div>
    </Modal>
  )
}
