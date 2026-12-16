'use client'
import { useState } from 'react'
import { ask, Modal, toast, toastError } from '@/components/feedback'
import { Icon } from '@/components/Icon'
import { useMe } from '@/components/Shell'
import { Help, Problem, Select, Text, Toggle, Top, Waiting } from '@/components/ui'
import { api, ApiError, loadAll } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import type { Admin } from '@/lib/types'

export default function Team() {
  const me = useMe()
  const { data, error, reload } = useLoad(() => loadAll<Admin>('/admins'))
  const [open, setOpen] = useState<Partial<Admin> | null>(null)
  async function remove(a: Admin) {
    if (!(await ask({ title: `Remove ${a.name}?`, text: 'They are logged out at once and cannot log in again.', yes: 'Remove', danger: true }))) return
    api(`/admins/${a.id}`, 'DELETE').then(() => { toast(`${a.name} removed`); reload() }, toastError)
  }
  return (
    <>
      <Top title="Team"><button type="button" className="btn wine" onClick={() => setOpen({ role: 'editor', active: true })}><Icon name="plus" />Add person</button></Top>
      <div className="count-line">People who can log in here<Help about="roles">The owner can do everything. An editor can work on orders, products, pages, photos and the blog, but cannot change settings or the team.</Help></div>
      {!data ? <Waiting error={error} /> : (
        <section className="panel">
          <table className="table">
            <thead><tr><th>Name</th><th>Email</th><th>Can do</th><th>Login</th><th /></tr></thead>
            <tbody>{data.map((a) => (
              <tr key={a.id}>
                <td><b>{a.name}{a.id === me.id && ' (you)'}</b></td><td data-label="Email" className="break">{a.email}</td>
                <td data-label="Can do">{a.role === 'owner' ? 'Everything' : 'Editor'}</td>
                <td data-label="Login"><span className={a.active ? 'pill live' : 'pill'}>{a.active ? 'Allowed' : 'Switched off'}</span></td>
                <td className="num"><span className="tools"><button type="button" className="btn icon" aria-label={`Edit ${a.name}`} onClick={() => setOpen(a)}><Icon name="edit" /></button>{a.id !== me.id && <button type="button" className="btn icon" aria-label={`Remove ${a.name}`} onClick={() => remove(a)}><Icon name="bin" /></button>}</span></td>
              </tr>
            ))}</tbody>
          </table>
        </section>
      )}
      {open && <PersonDialog person={open} self={open.id === me.id} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); toast('Saved'); reload() }} />}
    </>
  )
}

function PersonDialog({ person, self, onClose, onSaved }: { person: Partial<Admin>; self: boolean; onClose: () => void; onSaved: () => void }) {
  const [p, setP] = useState({ name: person.name ?? '', email: person.email ?? '', role: person.role!, active: person.active!, password: '' })
  const [problem, setProblem] = useState<ApiError | null>(null)
  const errors = problem?.fields ?? {}
  const save = () => {
    const { password, ...rest } = p
    api(person.id ? `/admins/${person.id}` : '/admins', person.id ? 'PUT' : 'POST', password ? p : rest).then(onSaved, setProblem)
  }
  return (
    <Modal title={person.id ? person.name! : 'Add a person'} onClose={onClose} foot={<button type="button" className="btn gold" disabled={!p.name || !p.email || (!person.id && !p.password)} onClick={save}>Save</button>}>
      <div className="stack">
        <Problem text={problem?.message} />
        <Text label="Name" value={p.name} max={60} error={errors.name} onChange={(name) => setP({ ...p, name })} />
        <Text label="Email" type="email" value={p.email} error={errors.email} onChange={(email) => setP({ ...p, email })} />
        {!self && <Select label="Can do" value={p.role} onChange={(role) => setP({ ...p, role: role as Admin['role'] })} options={[{ value: 'editor', label: 'Editor: orders, products, pages, blog' }, { value: 'owner', label: 'Owner: everything' }]} />}
        {!self && <Text label={person.id ? 'New password' : 'Password'} type="password" autoComplete="new-password" value={p.password} error={errors.password} onChange={(password) => setP({ ...p, password })} hint={person.id ? 'Leave empty to keep the old one. A new one logs them out everywhere.' : 'At least 10 letters or numbers. Give it to them yourself and ask them to change it.'} />}
        {!self && <Toggle label="Can log in" on={p.active} onChange={(active) => setP({ ...p, active })} />}
      </div>
    </Modal>
  )
}
