'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Modal, toastError } from '@/components/feedback'
import { Icon } from '@/components/Icon'
import { Live, Text, Top, Waiting } from '@/components/ui'
import { WebAddress } from '@/components/WebAddress'
import { api, ApiError, loadAll } from '@/lib/api'
import { toAddress } from '@/lib/format'
import { useLoad } from '@/lib/hooks'
import type { Page } from '@/lib/types'

export default function Pages() {
  const { data, error } = useLoad(() => loadAll<Page>('/pages'))
  const [adding, setAdding] = useState(false)
  return (
    <>
      <Top title="Pages"><button type="button" className="btn wine" onClick={() => setAdding(true)}><Icon name="plus" />New page</button></Top>
      <div className="count-line">Open a page to move its sections up and down, change the words and photos, or add new sections.</div>
      {!data ? <Waiting error={error} /> : (
        <ul className="page-grid">
          {data.map((p) => (
            <li key={p.id}><Link href={`/pages/${p.id}`} className="card page-card">
              <span className="grow"><b>{p.name}</b><small>{p.path}</small></span>
              <small>{p.sections.length} {p.sections.length === 1 ? 'section' : 'sections'}</small>
              <Live status={p.status} />
            </Link></li>
          ))}
        </ul>
      )}
      {adding && <NewPage onClose={() => setAdding(false)} />}
    </>
  )
}

function NewPage({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  async function create() {
    const key = address || toAddress(name)
    setBusy(true)
    try {
      const page = await api<Page>('/pages', 'POST', { key, path: `/${key}`, name, status: 'draft', seo: {} })
      router.push(`/pages/${page.id}`)
    } catch (e) {
      setErrors((e as ApiError).fields)
      toastError(e)
      setBusy(false)
    }
  }
  return (
    <Modal title="New page" onClose={onClose} foot={<button type="button" className="btn wine" disabled={busy || !name.trim()} onClick={create}>Create page</button>}>
      <div className="stack">
        <Text label="Page name" required value={name} max={60} error={errors.name} onChange={setName} hint="Only you see this name, for example Diwali offers." />
        <WebAddress prefix="/" name={name} value={address} isNew error={errors.path || errors.key} onChange={setAddress} />
        <p className="hint">The page starts as a draft. Add sections, then show it to shoppers when it is ready.</p>
      </div>
    </Modal>
  )
}
