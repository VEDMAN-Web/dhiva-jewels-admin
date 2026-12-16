'use client'
import { useState } from 'react'
import { ask, Modal, toast, toastError } from '@/components/feedback'
import { Icon } from '@/components/Icon'
import { AddressField, StoreAddresses } from '@/components/pickers'
import { Empty, Help, Problem, Text, Top, Waiting } from '@/components/ui'
import { api, ApiError, loadAll } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import type { Redirect } from '@/lib/types'

export default function Moved() {
  const { data, error, reload } = useLoad(() => loadAll<Redirect>('/redirects'))
  const [open, setOpen] = useState<Partial<Redirect> | null>(null)
  async function remove(r: Redirect) {
    if (!(await ask({ title: 'Delete this moved address?', text: `People who open ${r.from} will then see a page not found message.`, yes: 'Delete', danger: true }))) return
    api(`/redirects/${r.id}`, 'DELETE').then(() => { toast('Deleted'); reload() }, toastError)
  }
  return (
    <>
      <Top title="Moved addresses"><button type="button" className="btn wine" onClick={() => setOpen({})}><Icon name="plus" />Add one</button></Top>
      <div className="count-line">Old links that lead to a new page<Help about="moved addresses">When you change the web address of a product, collection, article or page, or delete it, we add a line here by ourselves. You only need to add one by hand for links we do not know about, for example an old link you printed on a card.</Help></div>
      {!data ? <Waiting error={error} /> : !data.length ? <Empty icon="moved" title="Nothing has moved"><p>That is good. Lines show up here when a web address changes.</p></Empty> : (
        <section className="panel">
          <table className="table">
            <thead><tr><th>Old address</th><th>Now leads to</th><th /></tr></thead>
            <tbody>{data.map((r) => (
              <tr key={r.id}>
                <td><b className="break">{r.from}</b></td><td data-label="Now leads to" className="break">{r.to}</td>
                <td className="num"><span className="tools"><button type="button" className="btn icon" aria-label={`Edit ${r.from}`} onClick={() => setOpen(r)}><Icon name="edit" /></button><button type="button" className="btn icon" aria-label={`Delete ${r.from}`} onClick={() => remove(r)}><Icon name="bin" /></button></span></td>
              </tr>
            ))}</tbody>
          </table>
        </section>
      )}
      {open && <MovedDialog item={open} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); toast('Saved'); reload() }} />}
    </>
  )
}

function MovedDialog({ item, onClose, onSaved }: { item: Partial<Redirect>; onClose: () => void; onSaved: () => void }) {
  const [from, setFrom] = useState(item.from ?? '')
  const [to, setTo] = useState(item.to ?? '')
  const [problem, setProblem] = useState<ApiError | null>(null)
  const save = () => api(item.id ? `/redirects/${item.id}` : '/redirects', item.id ? 'PUT' : 'POST', { from, to }).then(onSaved, setProblem)
  return (
    <Modal title={item.id ? 'Change moved address' : 'New moved address'} onClose={onClose} foot={<button type="button" className="btn gold" disabled={!from || !to} onClick={save}>Save</button>}>
      <div className="stack">
        <StoreAddresses />
        <Problem text={problem?.message} />
        <Text label="Old address" value={from} error={problem?.fields.from} placeholder="/old-page" onChange={setFrom} hint="Only the part after your store name, starting with /" />
        <AddressField label="Lead people to" value={to} error={problem?.fields.to} onChange={setTo} hint="Start typing to pick a page from your store" />
      </div>
    </Modal>
  )
}
