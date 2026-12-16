'use client'
import Link from 'next/link'
import { useState } from 'react'
import { api, loadAll } from '@/lib/api'
import { useLoad, useUnsaved } from '@/lib/hooks'
import type { Img, Status } from '@/lib/types'
import { toast, toastError } from './feedback'
import { Icon, type IconName } from './Icon'
import { Thumb } from './photos'
import { move, SortList } from './SortList'
import { Empty, Help, Live, Top, Waiting } from './ui'

export function ListEditor<T extends { id: string; status: Status; image?: Img }>({ title, kind, href, icon, newLabel, help, nameOf, about }: {
  title: string; kind: 'collections' | 'posts'; href: string; icon: IconName; newLabel: string; help: string
  nameOf: (item: T) => string; about: (item: T) => string
}) {
  const { data, setData, error } = useLoad(() => loadAll<T>(`/${kind}`))
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  useUnsaved(dirty)

  async function save() {
    setBusy(true)
    try {
      await api(`/${kind}/reorder`, 'POST', { ids: data!.map((d) => d.id) })
      setDirty(false)
      toast('Order saved')
    } catch (e) {
      toastError(e)
    }
    setBusy(false)
  }
  return (
    <>
      <Top title={title} dirty={dirty} busy={busy} onSave={dirty ? save : undefined} saveLabel="Save order">
        <Link href={`${href}/new`} className="btn wine"><Icon name="plus" />{newLabel}</Link>
      </Top>
      {!data ? <Waiting error={error} /> : data.length === 0 ? <Empty icon={icon} title="Nothing here yet"><p>Start with the {newLabel} button.</p></Empty> : (
        <>
          <div className="count-line">{data.length} in total<Help about="the order">{help}</Help></div>
          <SortList items={data} keyOf={(d) => d.id} nameOf={nameOf} className="small" onMove={(from, to) => { setData(move(data, from, to)); setDirty(true) }}>
            {(d, _, controls) => (
              <div className="card product short">
                {controls}
                <Link href={`${href}/${d.id}`} className="product-main"><Thumb img={d.image} /><span className="grow"><b>{nameOf(d)}</b><small>{about(d)}</small></span></Link>
                <Live status={d.status} />
                <Link href={`${href}/${d.id}`} className="btn icon" aria-label={`Edit ${nameOf(d)}`}><Icon name="edit" /></Link>
              </div>
            )}
          </SortList>
        </>
      )}
    </>
  )
}
