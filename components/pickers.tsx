'use client'
import { useState } from 'react'
import { loadAll } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import type { Collection, Img, Page, Post, Product, Status } from '@/lib/types'
import { Modal } from './feedback'
import { Icon } from './Icon'
import { Thumb } from './photos'
import { move, SortList } from './SortList'
import { Live, Search, Select, Text } from './ui'

export type Kind = 'products' | 'collections' | 'posts'
type Choice = { slug: string; name: string; image?: Img; status: Status }

const cache: Partial<Record<Kind, Promise<Choice[]>>> = {}
const loadChoices = (kind: Kind) =>
  (cache[kind] ??= loadAll<Product & Collection & Post>(`/${kind}`)
    .then((all) => all.map((d) => ({ slug: d.slug, name: d.name ?? d.title, image: d.images?.[0] ?? d.image, status: d.status })))
    .finally(() => setTimeout(() => delete cache[kind], 20_000)))
const useChoices = (kind: Kind) => useLoad(() => loadChoices(kind), [kind])

const one = { products: 'product', collections: 'collection', posts: 'article' }

export function PickMany({ kind, label, help, value, onChange, max = 50, error, required }: {
  kind: Kind; label: string; help?: string; value: string[]; onChange: (slugs: string[]) => void; max?: number; error?: string; required?: boolean
}) {
  const { data } = useChoices(kind)
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const find = (slug: string) => data?.find((c) => c.slug === slug)
  const name = (slug: string) => find(slug)?.name ?? slug
  return (
    <div className={error ? 'field wrong' : 'field'} role="group" aria-label={label}>
      <div className="label"><b>{label}{required && <em> (needed)</em>}</b><span className="count">{value.length} of {max}</span></div>
      {help && <p className="hint">{help}</p>}
      {value.length > 0 && (
        <SortList items={value} keyOf={(s) => s} nameOf={name} className="small" onMove={(from, to) => onChange(move(value, from, to))}>
          {(slug, _, controls) => (
            <div className="card pick">
              <Thumb img={find(slug)?.image} size="sm" />
              <span className="grow">{name(slug)}{data && find(slug)?.status !== 'live' && <small>{find(slug) ? 'Draft, shoppers do not see it' : 'No longer exists'}</small>}</span>
              <div className="tools">
                {controls}
                <button type="button" className="btn icon" aria-label={`Remove ${name(slug)}`} onClick={() => onChange(value.filter((s) => s !== slug))}><Icon name="close" /></button>
              </div>
            </div>
          )}
        </SortList>
      )}
      <button type="button" className="btn" onClick={() => setOpen(true)}><Icon name="plus" />Choose {kind === 'posts' ? 'articles' : kind}</button>
      {error && <p className="hint error">{error}</p>}
      {open && (
        <Modal title={`Choose ${kind === 'posts' ? 'articles' : kind}`} onClose={() => setOpen(false)} foot={<button type="button" className="btn wine" onClick={() => setOpen(false)}>Done</button>}>
          <Search label={`Search by ${one[kind]} name`} value={q} onChange={setQ} />
          <ul className="choices">
            {(data ?? []).filter((c) => c.name.toLowerCase().includes(q.toLowerCase())).map((c) => {
              const on = value.includes(c.slug)
              return (
                <li key={c.slug}>
                  <button type="button" aria-pressed={on} disabled={!on && value.length >= max} onClick={() => onChange(on ? value.filter((s) => s !== c.slug) : [...value, c.slug])}>
                    <Thumb img={c.image} size="sm" /><span className="grow">{c.name}</span>{c.status === 'draft' && <Live status="draft" />}<i className="tick">{on && <Icon name="check" size={16} />}</i>
                  </button>
                </li>
              )
            })}
          </ul>
          {value.length >= max && <p className="hint">You have picked the most allowed here ({max}). Remove one to pick another.</p>}
        </Modal>
      )}
    </div>
  )
}

export function PickCollection({ label, help, value, onChange, error, only }: { label: string; help?: string; value?: string; onChange: (slug: string) => void; error?: string; only?: Collection['kind'] }) {
  const { data } = useLoad(() => loadAll<Collection>('/collections'))
  const options = (data ?? []).filter((c) => !only || c.kind === only).map((c) => ({ value: c.slug, label: c.name }))
  return <Select label={label} help={help} value={value} onChange={onChange} error={error} options={[{ value: '', label: 'Not chosen' }, ...options]} />
}

export function AddressField(props: { label: string; help?: string; hint?: string; value?: string; onChange: (v: string) => void; error?: string; required?: boolean }) {
  return <Text {...props} placeholder="/jewellery/earrings" list="store-addresses" />
}

export function StoreAddresses() {
  const { data } = useLoad(async () => {
    const [pages, collections, products, posts] = await Promise.all([loadAll<Page>('/pages'), loadChoices('collections'), loadChoices('products'), loadChoices('posts')])
    return [
      ...pages.map((p) => ({ href: p.path, name: p.name })),
      ...collections.map((c) => ({ href: `/jewellery/${c.slug}`, name: c.name })),
      ...products.map((c) => ({ href: `/product/${c.slug}`, name: c.name })),
      ...posts.map((c) => ({ href: `/blog/${c.slug}`, name: c.name })),
    ]
  })
  return <datalist id="store-addresses">{data?.map((a) => <option key={a.href} value={a.href}>{a.name}</option>)}</datalist>
}
