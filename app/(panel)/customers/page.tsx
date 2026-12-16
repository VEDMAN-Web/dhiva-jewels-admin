'use client'
import { useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { toastError } from '@/components/feedback'
import { Icon } from '@/components/Icon'
import { Pager } from '@/components/Pager'
import { Empty, Help, Tabs, Top, Waiting } from '@/components/ui'
import { api } from '@/lib/api'
import { day, dayTime, whatsapp } from '@/lib/format'
import { useLoad } from '@/lib/hooks'
import type { List, Message, Subscriber } from '@/lib/types'

const SIZE = 50

function Customers() {
  const [show, setShow] = useState(useSearchParams().get('show') === 'messages' ? 'messages' : 'numbers')
  return (
    <>
      <Top title="Customers">{show === 'numbers' && <a className="btn wine" href="/api/a/subscribers?format=csv" download><Icon name="download" />Download list</a>}</Top>
      <Tabs label="What to show" value={show} onChange={setShow} tabs={[{ value: 'numbers', label: 'WhatsApp sign-ups' }, { value: 'messages', label: 'Messages' }]} />
      {show === 'numbers' ? <Numbers /> : <Messages />}
    </>
  )
}

function Numbers() {
  const [page, setPage] = useState(1)
  const { data, error } = useLoad(() => api<List<Subscriber>>(`/subscribers?page=${page}&limit=${SIZE}`), [page])
  if (!data) return <Waiting error={error} />
  if (!data.total) return <Empty icon="customers" title="No sign-ups yet"><p>Numbers from the WhatsApp sign-up section show up here.</p></Empty>
  return (
    <>
      <div className="count-line">{data.total} {data.total === 1 ? 'person' : 'people'} asked for updates<Help about="the list">These people agreed to get messages from you. Send only useful news, and stop when someone asks. The download opens in Excel or Google Sheets.</Help></div>
      <section className="panel">
        <table className="table">
          <thead><tr><th>Phone</th><th>Signed up on</th><th>Where</th><th>Status</th><th /></tr></thead>
          <tbody>{data.items.map((s) => (
            <tr key={s.id}>
              <td><b>{s.phone}</b></td><td data-label="Signed up on">{day(s.createdAt)}</td><td data-label="Where">{s.source}</td>
              <td data-label="Status"><span className={s.active ? 'pill live' : 'pill'}>{s.active ? 'Wants updates' : 'Stopped'}</span></td>
              <td className="num"><a className="link" target="_blank" rel="noreferrer" href={whatsapp(s.phone, 'Hello from Dhiva. ')}>Open WhatsApp</a></td>
            </tr>
          ))}</tbody>
        </table>
      </section>
      <Pager page={page} total={data.total} size={SIZE} onPage={setPage} />
    </>
  )
}

function Messages() {
  const [status, setStatus] = useState<'new' | 'done'>('new')
  const [page, setPage] = useState(1)
  const { data, error, reload } = useLoad(() => api<List<Message>>(`/messages?status=${status}&page=${page}&limit=${SIZE}`), [status, page])
  const mark = (m: Message) => api(`/messages/${m.id}`, 'PUT', { status: m.status === 'new' ? 'done' : 'new' }).then(reload, toastError)
  return (
    <>
      <Tabs label="Which messages" value={status} onChange={(v) => { setStatus(v); setPage(1) }} tabs={[{ value: 'new', label: 'To answer' }, { value: 'done', label: 'Done' }]} />
      {!data ? <Waiting error={error} /> : !data.items.length ? <Empty icon="chat" title={status === 'new' ? 'All answered' : 'Nothing here yet'}><p>{status === 'new' ? 'New messages from the store show up here.' : 'Messages you mark as done move here.'}</p></Empty> : (
        <ul className="stack">
          {data.items.map((m) => (
            <li key={m.id} className="panel message">
              <p><b>{m.phone}</b><small>{dayTime(m.createdAt)}{m.orderNumber && `, order ${m.orderNumber}`}</small></p>
              <p className="message-text">{m.text}</p>
              <div className="row">
                <a className="btn green" target="_blank" rel="noreferrer" href={whatsapp(m.phone, `Hello, this is Dhiva about your message${m.orderNumber ? ` for order ${m.orderNumber}` : ''}. `)}><Icon name="chat" />Answer on WhatsApp</a>
                <button type="button" className="btn" onClick={() => mark(m)}>{m.status === 'new' ? <><Icon name="check" />Mark as done</> : 'Move back to answer'}</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {data && <Pager page={page} total={data.total} size={SIZE} onPage={setPage} />}
    </>
  )
}

export default function Page() {
  return <Suspense><Customers /></Suspense>
}
